import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigRange,
  IAutoMovieRigSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import { TRIAL_ORIGIN } from "../trial/TRIAL_ORIGIN";
import { turnBy } from "../trial/turnBy";

/**
 * A metre from the soles to the hip joints. The reference point of each foot
 * is the ankle. The two masses are at the pelvis and half a metre above it.
 */
export function supportRig(props: supportRig.IProps = {}): IAutoMovieRig {
  const { heel = -0.125, toe = 0.2, ahead = 0, top = 30, lower = 40 } = props;
  const links: IAutoMovieRigLink[] = [];
  const joints: IAutoMovieRigJoint[] = [];
  const sites: IAutoMovieRigSite[] = [];
  const point = (x: number, y: number, z: number) => ({ x, y, z });
  const zero = TRIAL_ORIGIN.position;
  const link = (id: string, mass: number, centre = zero, bound = false): void => {
    links.push({
      id,
      mass: props.unweighed ? null : {
        mass, centre, moments: mass === 0 ? zero : point(2, 1, 2), products: zero,
      },
      solids: bound && props.bounds
        ? [{ id: id + "Ball", kind: "sphere", radius: 0.125, material: "rubber", transform: TRIAL_ORIGIN }]
        : [],
    });
  };
  const joint = (
    parent: string,
    child: string,
    position: IAutoMovieVector3,
    axes: readonly ("x" | "y" | "z")[],
    range: IAutoMovieRigRange = { least: -180, most: 180 },
  ): void => {
    joints.push({
      id: child, parent, child, frame: { ...TRIAL_ORIGIN, position },
      motion: {
        type: "axes",
        axes: axes.map((id) => ({
          id, motion: "turn", direction: { ...zero, [id]: 1 }, rest: 0, range,
        })),
      },
    });
  };
  const site = (id: string, body: string, position: IAutoMovieVector3, sole = false): void => {
    sites.push({
      id, material: "rubber",
      on: {
        type: "link", id: body, frame: {
          position, rotation: id === "back" ? TRIAL_ORIGIN.rotation
            : props.rounded ? turnBy("z", 180) : { x: 0, y: 0, z: 1, w: 0 },
        },
      },
      surface: sole && !props.points ? {
        type: "patch",
        outline: [{ x: -0.05, z: heel }, { x: 0.05, z: heel }, { x: 0.05, z: toe }, { x: -0.05, z: toe }],
      } : { type: "point" },
    });
  };
  link("pelvis", lower, point(0, 0, props.hipAhead ?? ahead));
  for (const [side, x] of [["left", 0.125], ["right", -0.125]] as const) {
    const thigh = side + "Thigh";
    const shank = side + "Shank";
    const foot = side + "Foot";
    const toes = side + "Toes";
    link(thigh, 0);
    link(shank, 0);
    link(foot, 0, zero, true);
    link(toes, 0, zero, true);
    joint("pelvis", thigh, point(x, 0, 0), ["x", "z", "y"]);
    joint(thigh, shank, point(0, -0.375, 0), ["x"], props.knee);
    joint(shank, foot, point(0, -0.5, 0), ["x", "z", "y"]);
    joint(foot, toes, point(0, -0.0625, 0), []);
    site(side + "Sole", foot, point(0, -0.125 + (props.rounded ? Number.EPSILON : 0), 0), true);
    site(side + "Ball", foot, point(0, -0.125, 0.125));
    site(side + "Heel", foot, point(0, -0.125, heel));
    site(side + "Toe", foot, point(0, -0.125, toe));
  }
  link("spine", top, point(0, 0.25, ahead));
  joint("pelvis", "spine", point(0, 0.25, 0), ["x"]);
  site("seat", "pelvis", point(0, -0.125, 0));
  site("back", "spine", point(0, 0.25, -0.125));
  return {
    type: "rig", id: "pair", links, joints, sites,
    materials: [{ id: "rubber", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
  };
}

export namespace supportRig {
  /** Geometry and mass of the measured body. */
  export interface IProps {
    /** Heel and toe measured along the foot, metres. */
    readonly heel?: number;
    readonly toe?: number;
    /** Forward offsets of the local mass centres, metres. */
    readonly ahead?: number;
    readonly hipAhead?: number;
    /** Upper and lower masses in kilograms. */
    readonly top?: number;
    readonly lower?: number;
    /** Degrees by which the knees bend. A half turn to both sides when absent, so that a leg may fold either way. */
    readonly knee?: IAutoMovieRigRange;
    /** Leave the segment masses unknown. */
    readonly unweighed?: boolean;
    /** Use point contacts instead of the whole patch. */
    readonly points?: boolean;
    /** Include the balls on which interval speed is bounded. */
    readonly bounds?: boolean;
    /** Start with a rounded half turn and a one-ulp gap above the floor. */
    readonly rounded?: boolean;
  }
}
