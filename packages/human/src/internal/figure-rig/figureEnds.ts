import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigBend,
  IAutoMovieRigEnd,
  IAutoMovieRigJoint,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { FIGURE_DIGITS } from "./FIGURE_DIGITS";
import { FIGURE_SIDES } from "./FIGURE_SIDES";

/**
 * The chains of a figure, each at rest where its site lies when every coordinate is 0.
 *
 * A foot stands under hips that lean, so its ends hang. A knee stays ahead. An elbow
 * stays down and back, which is assumed: no measured table by the place of the hand
 * exists, and this direction says nothing for a hand high above the shoulder.
 *
 * @param joints The joints of the figure, parents first.
 */
export function figureEnds(
  joints: readonly IAutoMovieRigJoint[],
  sites: readonly IAutoMovieRigSite[],
): readonly IAutoMovieRigEnd[] {
  const { ENDS, SITES } = AutoMovieHumanRigIds;
  const frames: Map<string, IAutoMovieRigidTransform> = new Map();
  for (const { parent, child, frame } of joints) {
    const carrier: IAutoMovieRigidTransform | undefined = frames.get(parent);
    // Only the root has no joint that leads to it, and its own frame is the figure's.
    frames.set(
      child,
      carrier === undefined
        ? frame
        : AutoMovieGeometryRigidTransform.prepareCompose(carrier)(frame),
    );
  }
  const elbow: IAutoMovieRigBendDirection = AutoMovieGeometryVector3.normalize({
    x: 0,
    y: -1,
    z: -1,
  });
  return [
    ...FIGURE_SIDES.flatMap((side): readonly IAutoMovieRigEnd[] => [
      end(ENDS[`${side}Hand`], "chest", SITES[`${side}Palm`], { bend: toward(`${side}LowerArm`, elbow) }),
      end(ENDS[`${side}Heel`], "hips", SITES[`${side}Heel`], { bend: toward(`${side}LowerLeg`, { x: 0, y: 0, z: 1 }), hangs: true }),
      end(ENDS[`${side}Toes`], "hips", SITES[`${side}ToePads`], { bend: toward(`${side}LowerLeg`, { x: 0, y: 0, z: 1 }), hangs: true }),
      ...FIGURE_DIGITS.map((digit) => end(ENDS[`${side}${digit}`], `${side}Hand`, SITES[`${side}${digit}Tip`])),
    ]),
    ...(sites.some(({ id }) => id === SITES.eyes) ? [end(ENDS.head, "chest", SITES.eyes)] : []),
  ];

  function end(
    id: string, from: AutoMovieHumanoidBone, site: string,
    more: Pick<IAutoMovieRigEnd, "bend" | "hangs"> = {},
  ): IAutoMovieRigEnd {
    const { on } = sites.find((one) => one.id === site)!;
    if (on.type !== "link")
      throw new Error(`The site ${site} has no rigid frame.`);
    const world: IAutoMovieRigidTransform = place(on.id, on.frame);
    const carrier: IAutoMovieRigidTransform | undefined = frames.get(from);
    return {
      id,
      from,
      site,
      rest: carrier
        ? AutoMovieGeometryRigidTransform.prepareRelative(carrier)(world)
        : world,
      ...more,
    };
  }

  function place(
    link: string,
    local: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    const carrier: IAutoMovieRigidTransform | undefined = frames.get(link);
    return carrier
      ? AutoMovieGeometryRigidTransform.prepareCompose(carrier)(local)
      : local;
  }
}

type IAutoMovieRigBendDirection = Extract<IAutoMovieRigBend, { readonly type: "toward" }>["direction"];

function toward(
  joint: AutoMovieHumanoidBone,
  direction: IAutoMovieRigBendDirection,
): IAutoMovieRigBend {
  return { type: "toward", joint, direction };
}
