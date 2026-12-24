import type {
  IAutoMovieQuaternion,
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createBarLink } from "./createBarLink";
import { EXCAVATOR_LENGTHS } from "./EXCAVATOR_LENGTHS";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { turnBy } from "./turnBy";

/** A driven turn. It reaches its greatest speed in two seconds, which is test data. */
function driven(id: string, range: IAutoMovieRigAxis["range"], rest: number, speed: number): IAutoMovieRigAxis {
  return {
    id, motion: "turn", direction: id === "swing" ? { x: 0, y: 1, z: 0 } : { x: -1, y: 0, z: 0 },
    range, rest, speed, acceleration: speed / 2,
  };
}

function joint(parent: string, child: string, position: IAutoMovieVector3, axis: IAutoMovieRigAxis): IAutoMovieRigJoint {
  return { id: axis.id, parent, child, frame: { position, rotation: TRIAL_ORIGIN.rotation }, motion: { type: "axes", axes: [axis] } };
}

/**
 * The plain machine of the trial: standing tracks, a house that turns without a
 * bound and three driven hinges.
 *
 * All links lie level toward +Z when every coordinate is 0. How its mass is
 * divided is unknown, so every link states `null`. At another scale the lengths
 * change and the speeds stay.
 *
 * @param scale 1 for the machine of the 30 t class.
 * @reference arXiv 2609.16696, equation 20: ranges and rest angles of boom, stick
 *   and bucket.
 * @reference arXiv 2501.01430, figure 6: steady speeds of boom and stick, read
 *   off a curve of a machine of 4 t. The speed of the bucket is test data and
 *   that of the swing is the one that a dealer states for the class.
 */
export function createExcavatorRig(scale: number): IAutoMovieRig {
  const s: number = scale;
  const { ahead, height, boom, stick, bucket } = EXCAVATOR_LENGTHS;
  const along = (length: number): IAutoMovieVector3 => ({ x: 0, y: 0, z: length * s });
  const bar = (id: string, from: IAutoMovieVector3, to: IAutoMovieVector3, radius: number): IAutoMovieRig["links"][number] =>
    createBarLink({ id, from, to, radius: radius * s, material: "steel", mass: null, centre: 0.5, gyration: 0.3 });
  const tip = (id: string, rotation: IAutoMovieQuaternion): IAutoMovieRigSite => ({
    id, material: "steel", on: { type: "link", id: "bucketLink", frame: { position: along(bucket), rotation } },
    surface: id === "teeth"
      ? { type: "line", points: [{ x: -0.6 * s, y: 0, z: 0 }, { x: 0.6 * s, y: 0, z: 0 }], closed: false, radius: 0 }
      : { type: "point" },
  });
  return {
    type: "rig", id: "machine", location: TRIAL_LOCATION,
    materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [
      bar("tracks", { x: 0, y: 0.5 * s, z: -1.8 * s }, { x: 0, y: 0.5 * s, z: 1.8 * s }, 0.5),
      bar("house", { x: 0, y: 0.6 * s, z: -1.8 * s }, { x: 0, y: 0.6 * s, z: 1 * s }, 0.6),
      bar("boomLink", TRIAL_ORIGIN.position, along(boom), 0.3),
      bar("stickLink", TRIAL_ORIGIN.position, along(stick), 0.2),
      bar("bucketLink", TRIAL_ORIGIN.position, along(bucket), 0.3),
    ],
    joints: [
      joint("tracks", "house", { x: 0, y: 1 * s, z: 0 }, driven("swing", null, 0, 59.4)),
      joint("house", "boomLink", { x: 0, y: (height - 1) * s, z: ahead * s }, driven("boom", { least: -8, most: 75 }, 30, 16)),
      joint("boomLink", "stickLink", along(boom), driven("stick", { least: -172, most: -22 }, -100, 23)),
      joint("stickLink", "bucketLink", along(stick), driven("bucket", { least: -160, most: 60 }, -20, 23)),
    ],
    sites: [tip("teeth", TRIAL_ORIGIN.rotation), tip("hook", turnBy("x", 90))],
  };
}
