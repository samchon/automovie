import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedCurve } from "../../../../tooling/test-runner/src/support/motions/preparedCurve";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * A placed performance orders the plans of entities and people and delivers
 * one stable film-time cue track to each cued entity.
 *
 * Scenarios:
 *
 * 1. The cart reads the horse's plan, then the rider reads the cart's plan.
 * 2. A wave entered at 2 s sends trot at 2.5 s and halt at 3 s. A cue beyond
 *    the wave's end is ignored. The rider sees the answer to the cue track.
 * 3. A cart led by the rider reads the rider's placed root. A trailer can
 *    then read the cart, but a performer who tries to read the cart is refused.
 * 4. A wave whose cue time depends on the entity's answer is refused.
 * 5. A cue to an unplaced entity, a dependency cycle, an unknown dependency,
 *    a duplicate id and an undeclared dependency each report their own axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both planning orders, the cue clock and active span, and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Places a typed playing and one-link entity plans through the performance constructor. The plans record their readers and cue tracks, and a legality rule counts placed schedules. The wave reads the placed plans and the led cart reads the rider as consumers do.
 * @evidence contracts/development/testing.md#independent-expectations The wave follows a two-second lead-in. Adding 0.5 and 1 s gives 2.5 and 3 s, while 3 s local is past its two-second duration. The horse's authored cue answer moves its x coordinate by 0.25 m, and a cart led at the rider's 1 m starting x gives 1 m to the trailer.
 */
export async function test_motions_perform_entities(): Promise<void> {
  const rider: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const horseModel: IAutoMovieEntity = body("horse");
  const cartModel: IAutoMovieEntity = body("cart");
  const trailerModel: IAutoMovieEntity = body("trailer");
  const order: string[] = [];
  const tracks: (readonly IAutoMovieScheduleCue[])[] = [];
  const heard: number[] = [];
  const horse: IAutoMovieMotionHumanPerformance.IEntity = {
    id: "horse",
    model: horseModel,
    plan({ cues }): IAutoMovieMotionEntityPlan {
      order.push("horse");
      tracks.push(cues);
      return still(horseModel, cues.length === 0 ? 0 : 0.25);
    },
  };
  let cartRead: string | undefined;
  const cart: IAutoMovieMotionHumanPerformance.IEntity = {
    id: "cart",
    model: cartModel,
    reads: ["horse"],
    plan(input): IAutoMovieMotionEntityPlan {
      order.push("cart");
      const read: IAutoMovieMotionEntityReader = input.entity("horse");
      cartRead = read.entity;
      return still(cartModel, read.root(2).position.x);
    },
  };

  function take(
    entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
    reads: readonly string[],
    cues: (
      context: IAutoMovieMotionHumanActionContext,
    ) => readonly IAutoMovieMotionHumanAuthoring.ICue[] = () => [],
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "entity-cues",
      performers: [
        {
          subject: "rider",
          body: rider,
          at: { x: 1, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("rider")
        .play({
          name: "leadIn",
          params: {},
          template: holdEnteredRoot,
        })
        .play({
          name: "wave",
          params: {},
          reads,
          template(context): IAutoMovieMotionHumanPrepared {
            for (const id of reads) {
              const x: number = context.entity!(id).root(context.offset).position.x;
              if (heard.at(-1) !== x) heard.push(x);
            }
            return { ...holdEnteredRoot(context), cues: cues(context) };
          },
        }).node,
      entities,
      rules: [
        {
          id: "observe-placement",
          check({ index }): string | null {
            // The legality rule sees each resolved schedule entry once.
            if (index === 0) order.push("rider");
            return null;
          },
        },
      ],
    });
  }

  take([cart, horse], ["cart"]);
  TestValidator.equals("the dependencies plan first", order, [
    "horse",
    "cart",
    "rider",
  ]);
  TestValidator.equals("the cart reads the horse", cartRead, "horse");
  TestValidator.predicate(
    "the rider reads the cart at rest",
    heard.length === 1 && nclose(heard[0]!, 0, 1e-12),
  );

  order.length = 0;
  tracks.length = 0;
  heard.length = 0;
  const cued: AutoMovieMotionHumanPerformance = take([horse], ["horse"], () => [
    { entity: "horse", name: "halt", time: 1 },
    { entity: "horse", name: "trot", time: 0.5 },
    { entity: "horse", name: "ignored", time: 3 },
  ]);
  TestValidator.predicate(
    "the wave is played from 2 to 4 s",
    nclose(cued.segments("rider")[1]!.entryTime, 2, 1e-12) &&
      nclose(cued.segments("rider")[1]!.end, 4, 1e-12),
  );
  TestValidator.equals("one cue answer between the rider's two passes", order, [
    "horse",
    "rider",
    "horse",
    "rider",
  ]);
  TestValidator.equals(
    "the sorted track excludes the late cue",
    tracks.map((track) => track.map(({ name }) => name)),
    [[], ["trot", "halt"]],
  );
  TestValidator.predicate(
    "the cues are on the film clock",
    nclose(tracks[1]![0]!.time, 2.5, 1e-12) &&
      nclose(tracks[1]![1]!.time, 3, 1e-12),
  );
  TestValidator.predicate(
    "the rider reads the original horse and its cue answer",
    heard.length === 2 &&
      nclose(heard[0]!, 0, 1e-12) &&
      nclose(heard[1]!, 0.25, 1e-12),
  );

  order.length = 0;
  let leader: string | undefined;
  let trailerRead: string | undefined;
  let trailerX: number | undefined;
  const ledCart: IAutoMovieMotionHumanPerformance.IEntity = {
    ...cart,
    reads: ["rider"],
    plan(input): IAutoMovieMotionEntityPlan {
      order.push("cart");
      const read: IAutoMovieMotionEntityReader = input.entity("rider");
      leader = read.entity;
      return still(cartModel, read.root(2).position.x);
    },
  };
  const trailer: IAutoMovieMotionHumanPerformance.IEntity = {
    id: "trailer",
    model: trailerModel,
    reads: ["cart"],
    plan(input): IAutoMovieMotionEntityPlan {
      order.push("trailer");
      const read: IAutoMovieMotionEntityReader = input.entity("cart");
      trailerRead = read.entity;
      trailerX = read.root(2).position.x;
      return still(trailerModel, trailerX);
    },
  };
  const led: AutoMovieMotionHumanPerformance = take(
    [trailer, ledCart, horse],
    [],
  );
  TestValidator.equals("placed rider leads the cart and trailer", order, [
    "horse",
    "rider",
    "cart",
    "trailer",
  ]);
  TestValidator.equals("the cart reads the rider", leader, "rider");
  TestValidator.equals("the trailer reads the cart", trailerRead, "cart");
  TestValidator.predicate(
    "the rider holds the entered position at film second 2",
    nclose(led.posture("rider")(2).root.x, 1, 1e-9),
  );
  TestValidator.predicate(
    "the trailer reads the cart at the rider's position",
    trailerX !== undefined && nclose(trailerX, 1, 1e-9),
  );

  const reading = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    take([ledCart], ["cart"]),
  );
  const shifting = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    take([horse], ["horse"], (context) => [
      {
        entity: "horse",
        name: "trot",
        time: 0.1 + context.entity!("horse").root(context.offset).position.x,
      },
    ]),
  );
  const stray = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    take([horse], [], () => [{ entity: "dog", name: "sit", time: 0.5 }]),
  );
  const loop = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    take([{ ...horse, reads: ["cart"] }, cart], []),
  );
  const unknown = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    take([{ ...horse, reads: ["mule"] }], []),
  );
  const twice = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    take([horse, horse], []),
  );
  const sneaky = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    take(
      [
        horse,
        {
          ...cart,
          reads: [],
          plan(input): IAutoMovieMotionEntityPlan {
            input.entity("horse");
            return still(cartModel);
          },
        },
      ],
      [],
    ),
  );
  TestValidator.equals(
    "each refusal on its axis",
    [
      [reading?.kind, reading?.axis],
      [shifting?.kind, shifting?.axis],
      [stray?.kind, stray?.axis, stray?.performer, stray?.act],
      [loop?.kind, loop?.axis],
      [unknown?.kind, unknown?.axis],
      [twice?.kind, twice?.axis],
      [sneaky?.kind, sneaky?.axis],
    ],
    [
      ["participant", "reads"],
      ["participant", "cues"],
      ["participant", "cues[0].entity", "rider", "wave"],
      ["participant", "reads"],
      ["participant", "entities[0].reads"],
      ["parameter", "entities[1].id"],
      ["participant", "reads"],
    ],
  );
}

/** A two-second action that holds its entered world root. */
function holdEnteredRoot(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const end: number = 2;
  const { translation, rotation } = context.entry.pose.root!;
  return {
    ...preparedMotion.of([
      {
        type: "root",
        start: 0,
        end,
        position: preparedCurve.held(translation.x, translation.y, translation.z),
        rotation: {
          times: [0, end],
          width: 4,
          degree: 0,
          coefficients: [0, 0, 0],
          origins: [rotation.x, rotation.y, rotation.z, rotation.w],
        },
      },
    ]),
    end,
  };
}

/** A one-link entity with no sites, slots or effectors. */
function body(id: string): IAutoMovieEntity {
  return {
    id,
    profile: null,
    rig: {
      id,
      bones: [
        {
          bone: "body",
          parent: null,
          rest: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          joint: { type: "fixed" },
        },
      ],
    },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  };
}

/** An entity stationary at an authored world x coordinate. */
function still(entity: IAutoMovieEntity, x: number = 0): IAutoMovieMotionEntityPlan {
  return {
    entity,
    start: 0,
    end: 10,
    pose: () => ({
      root: {
        position: { x, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      links: {},
      travels: {},
    }),
    rate: () => null,
    cycles: [],
    instants: [],
  };
}
