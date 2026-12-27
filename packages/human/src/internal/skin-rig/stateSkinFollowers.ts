import type {
  IAutoMovieRigAxis,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigJoint,
} from "@automovie/interface";

import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanHelper } from "./IHumanHelper";
import { SKIN_SLIDES } from "./SKIN_SLIDES";

/**
 * Tie the coordinates of a skin to the channels of the face and to the bones that they go along
 * with.
 *
 * A coordinate is its rest and the sum of what each of them gives it, cut at its range. One that a
 * pose states keeps that value. An axis that a joint does not have takes nothing.
 *
 * Where two links close a fissure from both sides, as the lids do, both turns together go no
 * further than to where the margins meet.
 *
 * @param joints The joints of the rig, a leader before what follows it.
 */
export function stateSkinFollowers({ joints, expressionJoints, helpers }: {
  readonly joints: readonly IAutoMovieRigJoint[];
  readonly expressionJoints: readonly IHumanChannelMotion[];
  readonly helpers: readonly IHumanHelper[];
}): readonly IAutoMovieRigCoupling[] {
  const terms: Map<string, ITerm[]> = new Map();
  const give = (of: string, axis: string, term: ITerm): void => {
    if (term.factor === 0) return;
    const key: string = keyOf(of, axis);
    terms.set(key, [...(terms.get(key) ?? []), term]);
  };
  for (const motion of expressionJoints) {
    const { channel, joint, way = [], yields } = motion;
    const coordinate = { of: channel };
    const move = (
      axis: string,
      read: (stage: Omit<IHumanChannelMotion.IStage, "at">) => number,
    ): void => {
      const full: number = read(motion);
      const passed: readonly number[] = way.map(read);
      // A straight way is one factor.
      const term: ITerm = passed.every(
        (value, i) => value === full * way[i]!.at,
      )
        ? { coordinate, factor: full }
        : {
            coordinate,
            factor: 1,
            table: {
              rows: [
                { at: 0, value: 0 },
                ...passed.map((value, i) => ({ at: way[i]!.at, value })),
                { at: 1, value: full },
              ],
            },
          };
      give(joint, axis, term);
      if (yields !== undefined)
        give(joint, axis, { ...term, factor: 0 - term.factor, times: { of: yields } });
    };
    move("flexion", ({ flexion }) => flexion);
    move("abduction", ({ abduction }) => abduction);
    move("twist", ({ twist }) => twist);
    for (const { id, axis } of SKIN_SLIDES)
      move(id, ({ translation }) => translation?.[axis] ?? 0);
  }
  for (const { bone, follow } of helpers)
    for (const { from, to, positive, negative } of follow?.terms ?? []) {
      const coordinate = { of: follow!.source, axis: from };
      give(
        bone,
        to,
        positive === negative
          ? { coordinate, factor: positive }
          : {
              coordinate,
              factor: 1,
              table: {
                rows: [
                  { at: -180, value: -180 * negative },
                  { at: 0, value: 0 },
                  { at: 180, value: 180 * positive },
                ],
              },
            },
      );
    }

  const axes: ReadonlyMap<string, IAutoMovieRigAxis> = new Map(
    joints.flatMap(({ id, motion }) =>
      motion.type === "axes"
        ? motion.axes.map((axis): [string, IAutoMovieRigAxis] => [
            keyOf(id, axis.id),
            axis,
          ])
        : [],
    ),
  );
  const ties: readonly IAutoMovieRigCoupling[] = joints.flatMap(
    ({ id: of, motion }) =>
      motion.type !== "axes"
        ? []
        : motion.axes.flatMap(
            ({ id: axis, rest }): readonly IAutoMovieRigCoupling[] => {
              const given: readonly ITerm[] | undefined = terms.get(
                keyOf(of, axis),
              );
              return given
                ? [
                    {
                      type: "sum",
                      id: keyOf(of, axis),
                      terms: [
                        { coordinate: { of, axis }, factor: -1 },
                        ...given,
                      ],
                      range: { least: 0 - rest, most: 0 - rest },
                    },
                  ]
                : [];
            },
          ),
  );
  const closures: readonly IAutoMovieRigCoupling[] = helpers.flatMap(
    ({ bone, closure }): readonly IAutoMovieRigCoupling[] => {
      if (!closure) return [];
      const { opposite, axis, contact } = closure;
      const [own, other] = [
        axes.get(keyOf(bone, axis))?.range,
        axes.get(keyOf(opposite, axis))?.range,
      ];
      return own && other
        ? [
            {
              type: "sum",
              id: `${bone}.closure`,
              terms: [
                { coordinate: { of: bone, axis }, factor: 1 },
                { coordinate: { of: opposite, axis }, factor: -1 },
              ],
              range: { least: own.least - other.most, most: contact },
            },
          ]
        : [];
    },
  );
  return [...ties, ...closures];
}

type ITerm = IAutoMovieRigCouplingSum.ITerm;

function keyOf(of: string, axis: string): string {
  return `${of}.${axis}`;
}
