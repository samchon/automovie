import { AutoMovieArchetypeGate } from "../index";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { archetypeExtent } from "../../../../test/src/features/internal/archetypeExtent";
import { archetypeModelSweep } from "../../../../test/src/support/archetypes/archetypeModelSweep";

/**
 * A tripod turnstile and a swing speed gate stand at Boon Edam's sizes, their
 * lane one of the maker's passages.
 *
 * Scenarios:
 *
 * 1. Over 200 seeds a turnstile's lane is exactly one of the Trilock's 457, 508
 *    and 559 mm, each drawn, centred on the origin beside its cabinet's face,
 *    its cabinet 965 mm high, and its arm at 838 mm reaching 416 mm into the
 *    lane from the cabinet's face.
 * 2. Over 200 seeds a speed gate's lane is exactly the Speedlane's 615 or 915 mm
 *    between its two cabinets' faces, each drawn, the cabinets 1035 mm high,
 *    the wings from 200 to 940 mm and meeting at the lane's middle.
 * 3. On both, `passage` is the lane's width and the cabinets' height, and `top`
 *    lies on the `-X` cabinet's top.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the turnstile arm and speed-gate wing dimensions, each catalogue lane width and the passage's centre and height.
 * @evidence contracts/development/testing.md#behavioral-verification Builds gates over the seed sweep and measures actual lane, cabinet and moving-barrier geometry. Reads passage and top contacts for the one-cabinet arm and both-cabinet wings.
 * @evidence contracts/development/testing.md#independent-expectations Uses Boon Edam's literal lane widths, 965 and 1035 mm cabinet heights and stated arm and wing sizes. Each passage frame must describe the clear lane between its measured side boundaries.
 */
export function test_archetype_gates(): void {
  const findings: string[] = [];
  function near(what: string, got: number, wanted: number): void {
    if (!(Math.abs(got - wanted) <= MM))
      findings.push(`${what}: ${got}, ${wanted} expected`);
  }

  // 1. and 2. The lanes.
  findings.push(
    ...archetypeModelSweep([
      {
        name: "turnstile passage",
        measure: (seed: number): readonly number[] => [
          AutoMovieArchetypeGate.create({ kind: "turnstile" }, seed).affordance(
            "passage",
          ).width!,
        ],
        models: [[0.457], [0.508], [0.559]],
        source: "Boon Edam Trilock 60",
      },
      {
        name: "speed gate passage",
        measure: (seed: number): readonly number[] => {
          const gate: ReturnType<typeof AutoMovieArchetypeGate.create> =
            AutoMovieArchetypeGate.create({ kind: "speedGate" }, seed);
          return [
            archetypeExtent(gate, "x", ["cabinet-left"]).low -
              archetypeExtent(gate, "x", ["cabinet-right"]).high,
          ];
        },
        models: [[0.615], [0.915]],
        source: "Boon Edam Speedlane Swing",
      },
    ]),
  );
  for (const seed of [0, 11]) {
    const turnstile: ReturnType<typeof AutoMovieArchetypeGate.create> =
      AutoMovieArchetypeGate.create({ kind: "turnstile" }, seed);
    const face: number = archetypeExtent(turnstile, "x", [
      "cabinet-right",
    ]).high;
    near(
      `turnstile ${seed}: the lane's half`,
      -face,
      turnstile.affordance("passage").width! / 2,
    );
    near(
      `turnstile ${seed}: the cabinet`,
      archetypeExtent(turnstile, "y").high,
      0.965,
    );
    const arm: { low: number; high: number } = archetypeExtent(turnstile, "y", [
      "arm",
    ]);
    near(
      `turnstile ${seed}: the arm's height`,
      (arm.low + arm.high) / 2,
      0.838,
    );
    near(
      `turnstile ${seed}: the arm's reach`,
      archetypeExtent(turnstile, "x", ["arm"]).high - face,
      0.416,
    );

    const gate: ReturnType<typeof AutoMovieArchetypeGate.create> =
      AutoMovieArchetypeGate.create({ kind: "speedGate" }, seed);
    near(
      `speed gate ${seed}: the cabinets`,
      archetypeExtent(gate, "y").high,
      1.035,
    );
    near(
      `speed gate ${seed}: the wings`,
      archetypeExtent(gate, "y", ["wing-left", "wing-right"]).high,
      0.94,
    );
    near(
      `speed gate ${seed}: the wings' lower edge`,
      archetypeExtent(gate, "y", ["wing-left", "wing-right"]).low,
      0.2,
    );
    near(
      `speed gate ${seed}: the wings meet`,
      archetypeExtent(gate, "x", ["wing-left"]).low,
      archetypeExtent(gate, "x", ["wing-right"]).high,
    );

    // 3. The contacts.
    for (const [name, model, cabinet] of [
      ["turnstile", turnstile, 0.965],
      ["speed gate", gate, 1.035],
    ] as const) {
      near(
        `${name} ${seed}: the passage's height`,
        model.affordance("passage").height!,
        cabinet,
      );
      const top: { low: number; high: number } = archetypeExtent(model, "x", [
        "cabinet-right",
      ]);
      near(
        `${name} ${seed}: the top over the -X cabinet`,
        model.affordance("top").frame.translation.x,
        (top.low + top.high) / 2,
      );
    }
  }
  TestValidator.equals(
    "turnstiles and speed gates stand at the maker's sizes",
    findings,
    [],
  );
}

/** A millimetre, the tolerance of #3368 for a placed contact. */
const MM: number = 1e-3;
