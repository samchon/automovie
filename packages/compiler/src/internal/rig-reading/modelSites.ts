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
import { rigidFrame } from "./rigidFrame";
import { siteSurface } from "./siteSurface";

/**
 * Make a site for each contact of a model.
 *
 * A contact that is a joint itself stands on the link that the joint moves, any other
 * one on the link that carries it. A joint whose contact is a bare point gives no
 * site, because the link of the same id is the same frame. A site whose id a link has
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
    if (own && surface.type === "point" && contact.load === undefined) return [];
    const link: string = own
      ? contact.id
      : contact.rides !== undefined && tree.frames.has(contact.rides) ? contact.rides : tree.root;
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

/** The frame of a contact in the model, with its outward normal along `+Y`. */
function frameOf(contact: IAutoMovieAffordance): IAutoMovieRigidTransform {
  const frame: IAutoMovieRigidTransform = rigidFrame(contact.frame);
  if (contact.kind !== "aperture") return frame;
  // An opening is stated from the middle of its lower edge, with +Z the way through.
  return AutoMovieGeometryRigidTransform.prepareCompose(frame)({
    position: { x: 0, y: (contact.height ?? 0) / 2, z: 0 },
    rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  });
}

/** What a contact that looks alike at every turn leaves open. */
function holdsOf(contact: IAutoMovieAffordance): IAutoMovieDirections | undefined {
  if (contact.symmetry !== "round") return undefined;
  return contact.kind === "surface" ? { turnY: { type: "open" } } : { turnX: { type: "open" } };
}
