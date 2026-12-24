import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieDirections,
  IAutoMovieRigSite,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { contactLink } from "./contactLink";
import { rigidFrame } from "./rigidFrame";
import { siteSurface } from "./siteSurface";

/**
 * Make a site for each contact of a model.
 *
 * A contact that is a joint itself stands on the link that the joint moves, any other
 * one on the link that carries it. A joint whose contact states no more than a point gives
 * no site, because the link of the same id is the same frame. A site whose id a link has
 * already is called `<id>#contact`.
 */
export function modelSites(
  source: Pick<IModelSource, "affordances" | "contacts" | "joints" | "solids">,
  tree: IModelTree,
): readonly IAutoMovieRigSite[] {
  const kinds: ReadonlyMap<string, string> = new Map(
    source.joints.map((joint): [string, string] => [joint.id, joint.kind]),
  );
  const parts: ReadonlyMap<string, string> = new Map(
    source.contacts.map((contact): [string, string] => [contact.id, contact.part]),
  );
  return source.affordances.flatMap((contact): readonly IAutoMovieRigSite[] => {
    const own: boolean = kinds.get(contact.id) === contact.kind;
    const surface: IAutoMovieRigSurface = siteSurface(contact);
    const bare: boolean = contact.surface === undefined && contact.holds === undefined && contact.load === undefined;
    if (own && surface.type === "point" && bare) return [];
    const link: string = contactLink(contact, source.joints, tree);
    const part: string | undefined = parts.get(contact.id) ?? contact.materialPart;
    const material: string | undefined = part === undefined ? undefined : source.solids[part]?.[0]?.material;
    const holds: IAutoMovieDirections | undefined = holdsOf(contact);
    return [{
      id: tree.frames.has(contact.id) ? `${contact.id}#contact` : contact.id,
      on: {
        type: "link",
        id: link,
        frame: AutoMovieGeometryRigidTransform.prepareRelative(tree.frames.get(link)!)(frameOf(contact)),
      },
      surface,
      ...(material === undefined ? {} : { material }),
      ...(holds === undefined ? {} : { holds }),
      ...(contact.load === undefined ? {} : { load: contact.load }),
    }];
  });
}

/** The frame of the surface of a contact in the model, with its outward normal along `+Y`. */
function frameOf(contact: IAutoMovieAffordance): IAutoMovieRigidTransform {
  const frame: IAutoMovieRigidTransform = rigidFrame(contact.frame);
  // A stated surface has its outward normal along +Y of its own frame.
  if (contact.surface !== undefined)
    return contact.surfaceFrame === undefined ? frame : AutoMovieGeometryRigidTransform.prepareCompose(frame)(contact.surfaceFrame);
  if (contact.kind !== "aperture") return frame;
  // An opening without one is stated from the middle of its lower edge, with +Z the way through.
  return AutoMovieGeometryRigidTransform.prepareCompose(frame)({
    position: { x: 0, y: (contact.height ?? 0) / 2, z: 0 },
    rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  });
}

/**
 * What a contact holds, or nothing where it holds all directions. One that states neither
 * this nor its surface and looks alike at every turn leaves that turn open.
 */
function holdsOf(contact: IAutoMovieAffordance): IAutoMovieDirections | undefined {
  if (contact.holds !== undefined) return contact.holds;
  if (contact.surface !== undefined || contact.symmetry !== "round") return undefined;
  return contact.kind === "surface" ? { turnY: { type: "open" } } : { turnX: { type: "open" } };
}
