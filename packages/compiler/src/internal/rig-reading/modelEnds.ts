import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieEffector,
  IAutoMovieModelRig,
  IAutoMovieRigBend,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { carrierOf } from "./carrierOf";
import { faceAt } from "./faceAt";
import { rigLosses } from "./rigLosses";

/**
 * Make a site for each effector of a model and an end for each that has a chain.
 *
 * The chain begins at the link that carries its first member. The site takes the
 * corners of the link's solids that lie in the plane of the contact, or is a point
 * where they span no area.
 *
 * A fold that is stated for a joint bends the chain in the plane of travel. A turn of
 * the sign `s` about the axis `a` moves the outer end, which lies along `l`, by
 * `s · (a × l)`. The joint itself gives way to the other side.
 *
 * An effector that no joint of its own chain moves has a site and no end. It is named in a
 * warning.
 *
 * @param taken Ids of the sites that are made already.
 */
export function modelEnds(
  source: Pick<IModelSource, "entity" | "joints" | "restLinks">,
  tree: IModelTree,
  links: readonly IAutoMovieRigLink[],
  taken: ReadonlySet<string>,
  report: IRigFinding[],
): IEnds {
  const sites: IAutoMovieRigSite[] = [];
  const ends: IAutoMovieModelRig.IEnd[] = [];
  const still: string[] = [];
  const parents: ReadonlyMap<string, string | null> = new Map(
    (source.entity?.rig.bones ?? []).map((bone): [string, string | null] => [
      bone.bone,
      bone.parent,
    ]),
  );
  for (const effector of source.entity?.effectors ?? []) {
    const { id, chain } = effector;
    const { link, frame } = carrierOf(source, tree, effector.link);
    const contact: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(frame)(
      effector.contact,
    );
    const solids: readonly IAutoMovieRigSolid[] = links.find((one) => one.id === link)?.solids ??
      [];
    const site: string = taken.has(id) || tree.frames.has(id)
      ? `${id}#contact`
      : id;
    sites.push({
      id: site,
      on: { type: "link", id: link, frame: contact },
      surface: faceAt(contact, solids),
      ...(solids.length === 0 ? {} : { material: solids[0]!.material }),
    });
    const before: string | null = chain[0] === undefined
      ? null
      : (parents.get(chain[0]) ?? null);
    const from: string | null = before === null
      ? null
      : carrierOf(source, tree, before).link;
    if (from === null || from === link) {
      still.push(id);
      continue;
    }
    const bend: IAutoMovieRigBend | undefined = bendOf(
      effector.swingFold,
      from,
      AutoMovieGeometryRigidTransform.preparePoint(tree.frames.get(link)!)(
        contact.position,
      ),
    );
    ends.push({ id, from, site, ...(bend === undefined ? {} : { bend }) });
  }
  report.push(
    ...rigLosses(still.map((id) => [id, "No joint of its own moves this effector, so it is a site and no end."])),
  );
  return { sites, ends };

  function bendOf(
    fold: IAutoMovieEffector.ISwingFold | undefined,
    from: string,
    tip: IAutoMovieVector3,
  ): IAutoMovieRigBend | undefined {
    const joint = source.joints.find((one) => one.id === fold?.link);
    if (fold === undefined || joint === undefined) return undefined;
    const frame: IAutoMovieRigidTransform = tree.frames.get(joint.id)!;
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
      AutoMovieGeometryRigidTransform.prepareDirection(frame)(
        joint.axes[0]!.direction,
      ),
      AutoMovieGeometryVector3.subtract(tip, frame.position),
    );
    // An outer end on the axis itself does not move, so the fold shows no side.
    if (AutoMovieGeometryVector3.length(across) === 0) return undefined;
    return {
      type: "travel",
      joint: joint.id,
      direction: AutoMovieGeometryRigidTransform.prepareLocalDirection(tree.frames.get(from)!)(
        AutoMovieGeometryVector3.normalize(
          AutoMovieGeometryVector3.scale(across, 0 - fold.direction),
        ),
      ),
    };
  }
}

/** What the parts of a model that reach for something add to its rig. */
interface IEnds {
  readonly sites: readonly IAutoMovieRigSite[];
  readonly ends: readonly IAutoMovieModelRig.IEnd[];
}
