import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { contactLink } from "./contactLink";
import { faceAt } from "./faceAt";
import { rigFinding } from "./rigFinding";
import { rigidFrame } from "./rigidFrame";
import { siteSurface } from "./siteSurface";
import { siteTurns } from "./siteTurns";

/**
 * Make a site for each contact of a model.
 *
 * A contact that is a joint itself stands on the link that the joint moves, any other
 * one on the link that carries it. A joint whose contact states nothing for a site gives
 * none, because the link of the same id is the same frame. A site whose id a link has
 * already is called `<id>#contact`.
 *
 * A contact without a surface gets the face that its part has there, and a point where that
 * part has none. One warning names all of them. What a contact is for decides nothing but the line
 * about which one turns that fits after half a turn as well.
 */
export function modelSites(
  source: Pick<IModelSource, "affordances" | "contacts" | "joints" | "solids">,
  tree: IModelTree,
  report: IRigFinding[],
): readonly IAutoMovieRigSite[] {
  const kinds: ReadonlyMap<string, string> = new Map(
    source.joints.map((joint): [string, string] => [joint.id, joint.kind]),
  );
  const parts: ReadonlyMap<string, string> = new Map(
    source.contacts.map((contact): [string, string] => [
      contact.id,
      contact.part,
    ]),
  );
  const assumed: string[] = [];
  const sites: readonly IAutoMovieRigSite[] = source.affordances.flatMap((
    contact,
  ): readonly IAutoMovieRigSite[] => {
    const { holds, load } = contact;
    const stated: IAutoMovieRigSurface | null = siteSurface(contact);
    if (
      stated === null && holds === undefined && load === undefined && kinds.get(contact.id) === contact.kind
    )
      return [];
    if (stated === null) assumed.push(contact.id);
    const frame: IAutoMovieRigidTransform = frameOf(contact);
    const link: string = contactLink(contact, source.joints, tree);
    const part: string | undefined = parts.get(contact.id) ?? contact.materialPart;
    const solids: readonly IAutoMovieRigSolid[] = part === undefined ? [] : (source.solids[part] ?? []);
    const turns: IAutoMovieRigSite.ITurns | null = siteTurns(contact);
    return [{
      id: tree.frames.has(contact.id) ? `${contact.id}#contact` : contact.id,
      on: {
        type: "link",
        id: link,
        frame: AutoMovieGeometryRigidTransform.prepareRelative(tree.frames.get(link)!)(frame),
      },
      surface: stated ?? faceAt(frame, solids),
      ...(solids.length === 0 ? {} : { material: solids[0]!.material }),
      ...(turns === null ? {} : { turns }),
      ...(holds === undefined ? {} : { holds }),
      ...(load === undefined ? {} : { load }),
    }];
  });
  if (assumed.length > 0)
    report.push(rigFinding({
      kind: "missing",
      severity: "warning",
      segments: [],
      value: assumed.join(", "),
      expected: "A surface at each contact",
      reason: "These contacts state no surface. Each is taken as the face that its part has there, or as a point where the part has none.",
      fix: "State the surface of the contact, or a point where it is one.",
    }));
  return sites;
}

/** The frame of the surface of a contact in the model, with its outward normal along `+Y`. */
function frameOf(
  { frame, surface, surfaceFrame }: IAutoMovieAffordance,
): IAutoMovieRigidTransform {
  const own: IAutoMovieRigidTransform = rigidFrame(frame);
  return surface === undefined || surfaceFrame === undefined
    ? own
    : AutoMovieGeometryRigidTransform.prepareCompose(own)(surfaceFrame);
}
