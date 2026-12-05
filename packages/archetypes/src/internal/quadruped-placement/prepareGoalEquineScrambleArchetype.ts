import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { IQuadrupedRidePoseGoal } from "./IQuadrupedRidePoseGoal";
import { AutoMovieArchetypeEquineScramble } from "../../animals/AutoMovieArchetypeEquineScramble";

/**
 * A hoof's goal while the horse scrambles: standing on its world foothold, or
 * swinging between two, raised clear of the face.
 */
export function prepareGoalEquineScrambleArchetype(
  windows: readonly AutoMovieArchetypeEquineScramble.IWindow[],
  fore: boolean,
  neutral: IAutoMovieVector3,
  attachment: IAutoMovieVector3,
  footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
  fixedFooting: boolean = false,
): (
  t: number,
  goal: IQuadrupedRidePoseGoal,
  placement: IAutoMovieTransform,
) => IQuadrupedRidePoseGoal {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const length: number = attachment.y - neutral.y;
  if (windows.length === 0 || footing === undefined)
    return (_t, goal): IQuadrupedRidePoseGoal => goal;
  const ground: AutoMovieArchetypeQuadrupedFooting.IPlan = footing;
  const height: number = (fore ? AutoMovieArchetypeEquineScramble.REACH : AutoMovieArchetypeEquineScramble.PUSH) * length;
  const spans: readonly ISpan[] = windows.map(
    (window: AutoMovieArchetypeEquineScramble.IWindow): ISpan => ({
      start: window.from,
      end: window.to,
      window,
      bounds: window.bounds.slice(0, -1).map((start, index) => {
        const end: number = window.bounds[index + 1]!;
        const middle: number = (start + end) / 2;
        const release: number = fore
          ? Math.max(window.from, start - (end - start) / 2)
          : start;
        const landing: number = fore ? middle : end;
        const from: ReadLanding = prepareLanding(window, release);
        const to: ReadLanding = prepareLanding(window, landing);
        const standing: ReadLanding = fore ? to : from;
        return {
          start,
          end,
          middle,
          swing: preparePath(from, to),
          standing: preparePath(standing),
        };
      }),
      after: AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        window.bounds.length,
        (index: number): number => window.bounds[index]!,
      ),
    }),
  );
  const holding: (t: number) => ISpan | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(spans);
  return (
    t: number,
    goal: IQuadrupedRidePoseGoal,
    placement: IAutoMovieTransform,
  ): IQuadrupedRidePoseGoal => {
    // A window holds the seconds strictly inside both of its ends.
    const span: ISpan | undefined = holding(t);
    if (span === undefined || t <= span.start) return goal;
    const window: AutoMovieArchetypeEquineScramble.IWindow = span.window;
    const amount: number = share(
      Math.min(
        1,
        (t - window.from) / window.entry,
        (window.to - t) / window.exit,
      ),
    );
    const { bounds } = span;
    const k: number = Math.min(
      bounds.length - 1,
      Math.max(0, span.after(t) - 1),
    );
    const bound: IBound = bounds[k]!;
    const { start, end, middle }: IBound = bound;
    // A fore stands from a bound's middle to its end and swings from its start to its middle; a hind the other way round.
    const swinging: boolean = fore ? t < middle : t >= middle;
    const ratio: number = swinging
      ? (t - (fore ? start : middle)) / (end - start) / 0.5
      : 0;
    const path: IPath = (swinging ? bound.swing : bound.standing)();
    const world: IAutoMovieVector3 = path.point(ratio);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      placement.rotation,
    );
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(world, placement.translation),
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      path.normal(ratio),
    );
    const arc: number = Math.sin(Math.PI * Math.min(1, Math.max(0, ratio)));
    const lift: number = swinging ? height * arc : 0;
    const fold: number = swinging ? AutoMovieArchetypeEquineScramble.FOLD * arc : 0;
    const x: number = goal.x ?? neutral.x;
    return {
      ...goal,
      x: x + (local.x - x) * amount,
      z: goal.z + (local.z - goal.z) * amount,
      orientation: AutoMovieEngineQuaternion.prepareSlerp(
        goal.orientation ?? AutoMovieEngineQuaternion.identity(),
        AutoMovieEngineQuaternion.multiply(
          inverse,
          path.rotation(ratio),
        ),
      )(amount),
      surface: {
        point: local,
        normal: AutoMovieEngineQuaternion.rotateVector(inverse, normal),
      },
      lift: goal.lift + (lift - goal.lift) * amount,
      fold: goal.fold + (fold - goal.fold) * amount,
    };
  };

  function prepareLanding(window: AutoMovieArchetypeEquineScramble.IWindow, time: number): ReadLanding {
    function land(): AutoMovieArchetypeQuadrupedFooting.ILanding {
      const placed: IAutoMovieTransform = window.place(time);
      return ground.landing(
        AutoMovieEngineVector3.add(
          placed.translation,
          AutoMovieEngineQuaternion.rotateVector(placed.rotation, neutral),
        ),
        placed.rotation,
      );
    }
    if (!fixedFooting) return land;
    try {
      const landing: AutoMovieArchetypeQuadrupedFooting.ILanding = land();
      return () => landing;
    } catch (error) {
      // A future foothold can refuse only when its swing or stance is read.
      return () => {
        throw error;
      };
    }
  }

  function preparePath(from: ReadLanding, to?: ReadLanding): () => IPath {
    function path(): IPath {
      const first: AutoMovieArchetypeQuadrupedFooting.ILanding = from();
      const last: AutoMovieArchetypeQuadrupedFooting.ILanding = to?.() ?? first;
      return {
        point: AutoMovieEngineVector3.prepareLerp(first.point, last.point),
        normal: AutoMovieEngineVector3.prepareLerp(first.normal, last.normal),
        rotation: AutoMovieEngineQuaternion.prepareSlerp(
          first.rotation,
          last.rotation,
        ),
      };
    }
    if (!fixedFooting) return path;
    try {
      const prepared: IPath = path();
      return () => prepared;
    } catch (error) {
      return () => {
        throw error;
      };
    }
  }
}

/**
   * A window's span, with the search of its bounds.
   */
interface ISpan extends AutoMovieEngineKeyframeSearch.IInterval {
  window: AutoMovieArchetypeEquineScramble.IWindow;
  bounds: readonly IBound[];
  after: (t: number) => number;
}

type ReadLanding = () => AutoMovieArchetypeQuadrupedFooting.ILanding;

interface IBound {
  start: number;
  end: number;
  middle: number;
  swing: () => IPath;
  standing: () => IPath;
}

interface IPath {
  point: (ratio: number) => IAutoMovieVector3;
  normal: (ratio: number) => IAutoMovieVector3;
  rotation: (ratio: number) => IAutoMovieQuaternion;
}
