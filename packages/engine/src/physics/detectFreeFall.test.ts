import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieBody,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEngineGravity,
  AutoMovieEngineSupportValidation,
} from "../index";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import {
  validationHasNoWarnings,
} from "../internal/test/archetypes/validationHasNoWarnings";
import {
  validationHasWarning,
} from "../internal/test/archetypes/validationHasWarning";
import {
  validationHasWarningCount,
} from "../internal/test/archetypes/validationHasWarningCount";

type Input = Parameters<typeof AutoMovieEngineSupportValidation.detectFreeFall>[0];

type Result = ReturnType<typeof AutoMovieEngineSupportValidation.detectFreeFall>;

describe("AutoMovieEngineSupportValidation.detectFreeFall", (): void => {
  /**
   * `detectFreeFall` warns about an unsupported, unattached declared body, emits
   * a fall event and proposes the free-fall arc y = y0 - g t^2 / 2.
   *
   * Fixture: a 1 kg body with its centre of mass at (0, 5, 0) and the square
   * footprint [-1, 1]^2 on the floor.
   *
   * Scenarios:
   *
   * 1. No support: a physics warning at `.gravity`, one `fall` event and an arc
   *    whose last height after the default 1 s is 5 - g / 2.
   * 2. A centre at (5, 5, 5) outside the footprint warns once, and the unnamed
   *    node's arc id carries "object"; inside the footprint: nothing.
   * 3. A null body, an attached body and an already falling body never warn; the
   *    `defies-gravity` intent keeps the event and drops the warning and arc.
   * 4. Margin -1 and fall duration 0 are range findings at `.margin` and
   *    `.fallDuration`.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Covers unsupported fall, support and attachment decisions, existing fall, gravity intent and invalid options.
   * @evidence contracts/development/testing.md#behavioral-verification Calls detectFreeFall with a declared body above a square footprint and inspects its event, advisory finding and proposed translation track.
   * @evidence contracts/development/testing.md#independent-expectations After one second of zero-start gravity, height is five minus half standard gravity. The chosen centre is inside or outside the footprint independently of the validator, while null, attached and already falling bodies need no new trajectory.
   */
  test("`detectFreeFall` warns about an unsupported, unattached declared body, emits a fall event and proposes the free-fall arc y = y0 - g t^2 / 2", (): void => {
    const body: IAutoMovieBody = {
      mass: 1,
      centerOfMass: null,
      friction: 0.5,
      restitution: 0.5,
    };
    const footprint: IAutoMovieVector3[] = [
      { x: -1, y: 0, z: -1 },
      { x: 1, y: 0, z: -1 },
      { x: 1, y: 0, z: 1 },
      { x: -1, y: 0, z: 1 },
    ];
    function fall(over: Partial<Input>): Result {
      return AutoMovieEngineSupportValidation.detectFreeFall({
        node: "crate",
        body,
        centerOfMass: { x: 0, y: 5, z: 0 },
        support: [],
        attached: false,
        falling: false,
        ...over,
      });
    }

    // 1.
    const unheld: Result = fall({});
    assert.ok(validationHasWarning("unheld", unheld.validation, "physics", ".gravity"), "gravity warning");
    assert.deepEqual(unheld.events.map((e) => e.kind), ["fall"], "one fall event");
    const track: IAutoMovieTrack | undefined = unheld.trajectory?.tracks.find(
      (t: IAutoMovieTrack): boolean =>
        t.channel.kind === "node" && t.channel.path === "translation",
    );
    assert.ok(track !== undefined &&
        nclose(
          track.values[track.values.length - 2]!,
          5 - 0.5 * AutoMovieEngineGravity.STANDARD,
        ), "arc height");

    // 2.
    const outside: Result = AutoMovieEngineSupportValidation.detectFreeFall({
      body,
      centerOfMass: { x: 5, y: 5, z: 5 },
      support: footprint,
      attached: false,
      falling: false,
    });
    assert.ok(validationHasWarningCount("outside", outside.validation, 1) &&
        outside.trajectory !== null &&
        outside.trajectory.id.includes("object"), "outside warns once");
    const supported: Result = fall({ support: footprint });
    assert.ok(validationHasNoWarnings("supported", supported.validation) &&
        supported.events.length === 0 &&
        supported.trajectory === null, "supported quiet");

    // 3.
    for (const [label, over] of [
      ["null body", { body: null }],
      ["attached", { attached: true }],
      ["falling", { falling: true }],
    ] satisfies [string, Partial<Input>][]) {
      const quiet: Result = fall(over);
      assert.ok(validationHasNoWarnings(label, quiet.validation) &&
          quiet.trajectory === null, label);
    }
    assert.equal(fall({ body: null }).events.length, 0, "null body has no event");
    const levitating: Result = fall({ physicsIntent: "defies-gravity" });
    assert.ok(validationHasNoWarnings("intent", levitating.validation) &&
        levitating.events.length === 1 &&
        levitating.trajectory === null, "intent");

    // 4.
    for (const [over, path] of [
      [{ margin: -1 }, ".margin"],
      [{ fallDuration: 0 }, ".fallDuration"],
    ] satisfies [Partial<Input>, string][]) {
      const refused: Result = fall(over);
      assert.ok(refused.validation.success === false &&
          hasViolation(refused.validation, "range", path), path);
    }
  });
});
