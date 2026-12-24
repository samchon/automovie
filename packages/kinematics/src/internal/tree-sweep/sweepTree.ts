import type { IAutoMovieRigMass, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { refuseWay } from "../path-laying/refuseWay";
import type { ISweptLinks } from "./ISweptLinks";
import { sweepFrames } from "./sweepFrames";
import { sweepMass } from "./sweepMass";
import { writeDerivative } from "./writeDerivative";

const PRODUCER: string = "AutoMovieKinematicsTreeSweep.sweep";
const DEGREE: number = 180 / Math.PI;

/** Answer one request of the sweep: what is missing for it, or the frames and what was wanted beside them. */
export function sweepTree(
  { rig, pose, want }: AutoMovieKinematicsTreeSweep.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> {
  if (want.velocities && !(pose.velocity && pose.rates))
    return refuseWay(PRODUCER, {
      kind: "missing",
      value: null,
      expected: `The velocity of the root and the rate of each coordinate of ${rig.rig.id}`,
      reason: `The pose of ${rig.rig.id} states where it is and not how it moves, so its links have no velocity.`,
      fix: "Ask with the rates of the pose, or without velocities.",
    }, ["bodies", pose.body]);

  const masses: IAutoMovieRigMass[] = [];
  if (want.mass) {
    const stated: ReadonlyMap<string, IAutoMovieRigMass | null> = new Map(
      rig.rig.links.map(({ id, mass }) => [id, mass]),
    );
    for (const { id } of rig.links) {
      const mass: IAutoMovieRigMass | null = stated.get(id) ?? null;
      if (mass === null)
        return refuseWay(PRODUCER, {
          kind: "missing",
          value: null,
          expected: `The mass of the link ${id}`,
          reason: `The rig ${rig.rig.id} does not state what ${id} weighs, so the body has no known centre of mass.`,
          fix: `State the mass of ${id}, 0 kilograms when it has none.`,
        }, ["links", rig.rig.links.findIndex((link) => link.id === id), "mass"]);
      masses.push(mass);
    }
    if (masses.every(({ mass }) => mass === 0))
      return refuseWay(PRODUCER, {
        kind: "missing",
        value: 0,
        expected: `A mass above 0 kilograms in ${rig.rig.id}`,
        reason: `Every link of ${rig.rig.id} weighs 0 kilograms, and a body without mass has no centre of mass.`,
        fix: "State the mass of at least one link.",
      }, ["links"]);
  }

  let skip: Uint8Array | null = null;
  if (want.links && !want.mass) {
    skip = new Uint8Array(rig.links.length).fill(1);
    for (const asked of [want.links, want.derivatives ?? new Int32Array()])
      for (const link of asked)
        for (let above: number = link; above >= 0 && skip[above]; above = rig.links[above]!.parent) skip[above] = 0;
    skip[0] = 0;
  }
  const swept: ISweptLinks = sweepFrames(rig, pose, skip, want.velocities === true);
  const { frames, velocities } = swept;
  if (velocities)
    for (let link: number = 0; link < rig.links.length; ++link)
      for (let axis: number = 3; axis < 6; ++axis)
        velocities[6 * link + axis] = velocities[6 * link + axis]! * DEGREE;
  return {
    success: true,
    value: {
      frames,
      velocities,
      derivatives: want.derivatives ? Array.from(want.derivatives, (link: number): Float64Array => writeDerivative(rig, swept, link)) : null,
      mass: want.mass ? sweepMass(rig, swept, masses) : null,
    },
  };
}
