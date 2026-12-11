import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTypeText,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { readHumanObjectArticulation } from "../../object-articulation/readHumanObjectArticulation";
import { HOVER as HUMAN_TYPING_PASSAGE_HOVER } from "./HOVER";
import type { IKeyboardStroke } from "./IKeyboardStroke";
import { TRAVEL as HUMAN_TYPING_PASSAGE_TRAVEL } from "./TRAVEL";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * Prepare a keyboard's keys, which refuse at a time the covers that cross the
 * fingertips' path over them.
 */
export function prepareKeyboardClearance(
  read: IAutoMovieMotionHumanPropReader,
  framePoint: ReturnType<typeof prepareHumanFramePoint>,
  keys: readonly IAutoMovieMotionHumanTypeText.IKeyResult[],
  home: readonly IAutoMovieVector3[],
): (t: number) => void {
  // A moving cover can obstruct a stroke. The fixed deck is the intended
  // bearing surface and the modeled key travel goes below its face.
  const driven: readonly string[] = (read.prop.affordances ?? [])
    .flatMap((affordance: IAutoMovieAffordance): string[] =>
      affordance.kind === "hinge" ? (affordance.parts ?? []) : [],
    )
    .filter(
      (value: string, at: number, list: readonly string[]): boolean =>
        list.indexOf(value) === at,
    );
  if (driven.length === 0) return (): void => {};
  const planned: IKeyboardStroke[] = keys.map(
    (key: (typeof keys)[number]): IKeyboardStroke => ({
      from: framePoint({ ...key.at, y: HUMAN_TYPING_PASSAGE_HOVER }),
      to: framePoint({ ...key.at, y: -HUMAN_TYPING_PASSAGE_TRAVEL }),
    }),
  );
  const { prop } = read;
  return (t: number): void => {
    const snapshot: IAutoMovieMotionHumanPropReader.ISnapshot | undefined =
      read.snapshot?.(t);
    function articulated(): Pick<typeof prop, "shapes"> {
      if (prop.poseAt === undefined && prop.articulate === undefined)
        return prop;
      const state: NonNullable<
        ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["state"]>>
      > = read.state?.(t) ?? {};
      return prop.poseAt?.(t, state) ?? (prop.articulate === undefined
        ? prop
        : readHumanObjectArticulation(prop, state).value);
    }
    const shapes: readonly IAutoMoviePhysicalShape[] =
      (snapshot?.posed ?? articulated()).shapes ?? [];
    const covers: IAutoMoviePhysicalShape[] = shapes.filter(
      (shape: IAutoMoviePhysicalShape): boolean => driven.includes(shape.id),
    );
    if (covers.length === 0) return;

    // The fingertips hover over their home keys while the covers are read.
    const resting: IAutoMovieVector3[] = home.map(
      (position: IAutoMovieVector3): IAutoMovieVector3 =>
        framePoint({ ...position, y: HUMAN_TYPING_PASSAGE_HOVER }),
    );
    const propFrame: IAutoMovieRigidTransform =
      snapshot?.frame ?? read.frame(t);
    const roundoff: number = 1e-9;
    for (const shape of covers) {
      const distance: AutoMovieEnginePhysics.SegmentDistance =
        AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(
          propFrame,
        );
      if (
        resting.some(
          (point: IAutoMovieVector3): boolean =>
            distance(point, point) < -roundoff,
        ) ||
        planned.some(
          (stroke: IKeyboardStroke): boolean =>
            distance(stroke.from, stroke.to) < -roundoff,
        )
      )
        throw createHumanMotionAbort({
          kind: "affordance",
          axis: "keyboard",
          value: read.prop.subject,
          reason: `${shape.id} crosses the fingertip path over ${read.prop.subject}'s keys`,
          fix: "open the cover clear of the keys before typing",
        });
    }
  };
}
