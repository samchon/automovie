import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigJointBall } from "@automovie/interface";

const LEVEL = { x: 0, y: 0, z: 0, w: 1 };

/**
 * A mast on a ball, a collar that turns with its swing, and a crank with a piston.
 *
 * The collar stands still for the first 30 degrees of the swing and then turns by half of it. The
 * piston lies at 0 where the crank does.
 *
 * @param border Measured border of the mast. Absent, an ellipse of 120 degrees to each side bounds it.
 */
export function drawFollowers(border?: IAutoMovieRigJointBall.IBorder): IAutoMovieRig {
  const range = { least: -120, most: 120 };
  const joint = (id: string, x: number, motion: IAutoMovieRigJoint["motion"]): IAutoMovieRigJoint =>
    ({ id, parent: "ground", child: id, frame: { position: { x, y: 0, z: 0 }, rotation: LEVEL }, motion });
  const axis = (motion: "turn" | "slide", least: number, most: number): IAutoMovieRigJoint["motion"] => ({
    type: "axes", axes: [{ id: "only", motion, direction: motion === "turn" ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 }, range: { least, most }, rest: 0 }],
  });
  return {
    type: "rig", id: "followers", location: { file: "followers.ts", line: 1, column: 1 },
    links: ["ground", "mast", "collar", "crank", "piston"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [
      joint("mast", 0, {
        type: "ball", axis: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 },
        x: { range, rest: 0 }, y: { range, rest: 0 }, twist: { range: { least: -10, most: 10 }, rest: 0 }, ...(border === undefined ? {} : { border }),
      }),
      joint("collar", 1, axis("turn", -90, 90)), joint("crank", 2, axis("turn", -720, 720)), joint("piston", 3, axis("slide", -1, 1)),
    ],
    couplings: [
      {
        type: "swing", id: "lead", ball: "mast", from: { x: 0, y: 1, z: 0 }, follower: { of: "collar" },
        rows: [{ angle: 0, follower: 0 }, { angle: 30, follower: 0 }, { angle: 150, follower: 60 }],
      },
      { type: "rod", id: "drive", leader: { of: "crank" }, follower: { of: "piston" }, crank: 0.05, rod: 0.15 },
    ],
  };
}
