import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanDuck, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanDefault, IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform, IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";

import { AutoMovieMotionHumanDuck } from "../../authoring/AutoMovieMotionHumanDuck";
import { prepareDucked } from "./prepareDucked";
import type { IKey } from "./IKey";
import { BOWED } from "./BOWED";
import { sunk } from "./sunk";

/**
 * Ducks under an edge over a window, the head going down before the edge
 * arrives and coming up after it has passed.
 */
export function duckUnder<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanDuck.IUnder<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const margins: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.margin === undefined
      ? AutoMovieMotionHumanDefaults.number(context, { key: "duck.margin" })
      : undefined;
  const margin: number = props.margin ?? margins!.value;
  const leads: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.lead === undefined
      ? AutoMovieMotionHumanDefaults.number(context, { key: "duck.lead" })
      : undefined;
  const lead: number = props.lead ?? leads!.value;
  const start: number = Math.max(0, props.phases.time(props.start) - lead);
  const end: number = Math.min(
    props.phases.end,
    props.phases.time(props.end) + lead,
  );
  const ramp: number = Math.min(lead, (end - start) / 2);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const edge: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.edge });
  const depth: (
    edge: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanDuck.IDuck = AutoMovieMotionHumanDuck.prepareDepth(context.body, {
    posture: entry,
    margin,
  });
  const ducked: (
    duck: IAutoMovieMotionHumanDuck.IDuck,
  ) => IAutoMovieMotionHumanPosture = prepareDucked(context.body, entry);
  function fitted(t: number): IKey {
    const duck: IAutoMovieMotionHumanDuck.IDuck = depth(edge(t));
    return { time: t, posture: ducked(duck), duck };
  }
  const full: readonly IKey[] =
    end - ramp === start + ramp
      ? [fitted(start + ramp)]
      : [fitted(start + ramp), fitted(end - ramp)];
  const rest: readonly IKey[] =
    ramp > 0
      ? [start, end].map(
          (time: number): IKey => ({
            time,
            posture: entry,
            duck: { share: 0, drop: 0 },
          }),
        )
      : [];
  const keys: readonly IKey[] = [...full, ...rest].sort(
    (a: IKey, b: IKey): number => a.time - b.time,
  );
  const window: { start: number; end: number } = { start, end };
  const bow: IAutoMovieMotionHumanPreparedTrack[] = BOWED.map(
    ({ bone, angles }): IAutoMovieMotionHumanPreparedTrack => {
      const [bent, spread, turned] = angles(entry) ?? [0, 0, 0];
      return prepareHumanJointTrack({
        ...window,
        bone,
        blend: "add",
        angles: keys.map(
          (key: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const [f, a, w] = angles(key.posture) ?? [0, 0, 0];
            return {
              type: "stop",
              time: key.time,
              value: { x: f - bent, y: a - spread, z: w - turned },
            };
          },
        ),
      });
    },
  );
  const drops: boolean = keys.some((key: IKey): boolean => key.duck.drop > 0);
  return prepareHumanPart({
    tracks: drops ? [...bow, ...sunk(context, keys, window)] : bow,
    defaults: [margins, leads].flatMap(
      (
        numbered: IAutoMovieMotionHumanDefault.INumbered | undefined,
      ): IAutoMovieMotionHumanDefault.IUse[] =>
        numbered === undefined ? [] : [numbered.use],
    ),
  });
}
