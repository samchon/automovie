---
name: motion
description: Stages a screenplay beat with installed motions and checks the played result.
---

# Motion

## Stage the beat

<!-- @reference Production director, first programming assignment. Story planning, performance study. -->

Name the change the audience must see and the cue that makes it happen. In the registered shot, play one actor from the preceding pose through the consequence. Include the support and [props](../3d-modeling/archetypes.md) the actor touches. Add the partner before judging a shared contact.

## Choose an action

<!-- @reference AutoMovieMotionHumanHandling.pickUp, putDownPlaying and AutoMovieMotionHumanExchange.handOver and receive. -->

Search the [installed declarations](../development/sdk.md) of `@automovie/motions` by activity, then by verb. Compare the required starting grip, support and exit with the adjacent beats. Follow the action's parameters into `@automovie/interface` for the target frame and available choices.

- Across a counter, sequence the giver's `AutoMovieMotionHumanHandling.putDownPlaying` and the receiver's `pickUp`. Check that the prop rests unheld from `placed` to `gripClosed`. The giver's fingers finish opening at `release`.
- For a direct pass, put `AutoMovieMotionHumanExchange.receive` first and `handOver` second in `AutoMovieMotionHumanChain.together`. Give both parts the receiver's free handle on the same prop. The giver already holds a distinct grip. Check that both hands hold it between `gripClosed` and `release`.

## Compose the passage

<!-- @reference AutoMovieMotionHumanChainCore.play, over, sync and until. AutoMovieMotionHumanPerformance.prepare, time and prop. -->

For a pickup followed by a pause, supply the scene's performer, a carton with side handles in reach and the film seed. Choose the handle by its position on the carton, independently of the hand.

```ts
import type { IAutoMovieMotionHumanPerformer, IAutoMovieMotionHumanProp } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain, AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandling, AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

function rehearse(actor: IAutoMovieMotionHumanPerformer, carton: IAutoMovieMotionHumanProp, seed: string) {
  const part = AutoMovieMotionHumanChain.subject(actor.subject)
    .play({
      name: "pickUp", anchor: "take", template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: carton.subject, handle: "right", hand: "left" },
    })
    .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.6 } });
  return AutoMovieMotionHumanPerformance.prepare({
    seed, performers: [actor], props: [carton], composition: part.node,
  });
}
```

Use `over` for a gesture the underlying action leaves free. Apply cuts with `until` before `sync`. To time a reaction to the carton leaving the counter, sync it to `{ of: "take", event: "liftOff" }`. Closure comes earlier.

[Play and check](playback.md) the passage in the [delivery view](shot.md) before extending it.

## Physical response

<!-- @reference AutoMovieMotionHumanPerformance.simulate and IAutoMovieMotionHumanSimulationWindow. -->

Use the authored path for a known result. If a fall needs a physical response, call `simulate` only for the affected performers and interval. Check the result and play the returned performance through both boundaries.

## Missing capability

<!-- @reference Published @automovie/motions package guide and public exports. -->

If a supported action fails on valid inputs, send the package owner the smallest failing passage and its findings. Only when no installed combination can express the beat, open `node_modules/@automovie/motions/AGENTS.md` in the production's resolved installation and follow its guidance for authoring an action. Choose the action's calculations under the root `optimization` skill.
