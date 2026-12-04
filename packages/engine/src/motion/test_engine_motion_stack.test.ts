import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  IAutoMovieMotionInfluence,
  IAutoMovieMotionModifier,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_motion_stack(): void {
  const window: IAutoMovieMotionInfluence = {
    start: 1,
    end: 3,
    rise: 0.5,
    fall: 0.5,
    peak: 1,
  };
  const probe = (
    name: string,
    stage: IAutoMovieMotionModifier.Stage,
    write: (x: number) => number,
    influence: IAutoMovieMotionInfluence = window,
  ): Modifier => ({
    name,
    stage,
    channels: ["x"],
    influence,
    write: (props: IAutoMovieMotionModifier.IWrite<number>): number =>
      write(props.posture),
  });

  assert.deepEqual(
    AutoMovieEngineMotionStack.order([
    probe("layer-a", "layer", (x: number): number => x),
    probe("aim", "aim", (x: number): number => x),
    probe("layer-b", "layer", (x: number): number => x),
    probe("warp", "warp", (x: number): number => x),
]).map((m: Modifier): string => m.name),
    ["warp", "aim", "layer-a", "layer-b"],
    "stages run in order, the list order kept within one",
  );

  const weight = AutoMovieEngineMotionStack.prepareWeight(window);
  const stepped = AutoMovieEngineMotionStack.prepareWeight({
    ...window,
    rise: 0,
    peak: 0.4,
  });
  assert.ok(
    weight(0.5) === 0 &&
    weight(3.5) === 0 &&
    weight(2) === 1 &&
    Math.abs(weight(1.25) - 0.5) < 1e-12 &&
    Math.abs(weight(2.75) - 0.5) < 1e-12 &&
    stepped(1) === 0.4,
    "the weight's closed-form values",
  );
  const step = (start: number, end: number) =>
    AutoMovieEngineMotionStack.prepareWeight({
      start,
      end,
      rise: 0,
      fall: 0,
      peak: 0.5,
    });
  const empty = step(2, 2);
  const before = step(1, 2);
  const after = step(2, 3);
  assert.ok(
    [2.25, 2, 1.75, 2].every((t) => empty(t) === 0) &&
    before(1.75) === 0.5 && before(2) === 0 &&
    after(1.75) === 0 && after(2) === 0.5,
    "only the later window owns the shared edge",
  );

  let silent: number = 0;
  const modifiers: Modifier[] = [
    probe("set", "aim", (): number => 5),
    probe("add", "layer", (x: number): number => x + 4, {
      ...window,
      peak: 0.5,
    }),
    probe(
      "never",
      "contact",
      (x: number): number => {
        ++silent;
        return x;
      },
      { ...window, start: 5, end: 6 },
    ),
  ];
  const apply = (count?: number): number =>
    AutoMovieEngineMotionStack.prepareApply<"x", number, Modifier>({
      modifiers,
      ...(count === undefined ? {} : { count }),
      blend: (
        before: number,
        after: number,
        __: readonly "x"[],
        w: number,
      ): number => before + (after - before) * w,
    })({
      posture: 1,
      time: 2,
      write: (modifier: Modifier, _: number, posture: number): number =>
        modifier.write({ posture, time: 2, before: (): number => 1 }),
    });
  assert.ok(
    apply() === 7 && apply(1) === 5 && silent === 0,
    "each output blends by its weight in run order",
  );
}

/** A scalar pose's modifier, for the stack's arithmetic alone. */
type Modifier = IAutoMovieMotionModifier<"x", number>;
