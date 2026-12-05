import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import {
  AutoMovieArchetypeBag as Bag,
  AutoMovieArchetypeBag,
  AutoMovieArchetypeUnits,
} from "../index";

test("the IATA suitcase accepts its 1.1 metre pull setting", (): void => {
  const suitcase = Bag.create({ kind: "suitcase", model: "iata", pull: "pull110" }, 31);
  assert.ok(Math.abs(suitcase.dimensions.pullHeight! - 1.1) <= 1e-12);
});

test("keeps bag sizes and grip positions within their published bounds", (): void => {
  function bag(
    kind: "suitcase" | "briefcase" | "toolbox" | "handbag" | "duffel",
    seed: number,
  ): ReturnType<typeof AutoMovieArchetypeBag.create> {
    return AutoMovieArchetypeBag.create({ kind }, seed);
  }
  function row(
    name: string,
    minimum: number,
    maximum: number,
    source: string,
    measure: (seed: number) => number,
  ): archetypeBandSweep.IRow {
    return { name, minimum, maximum, source, measure };
  }
  const ATTACHE: string = "Samsonite and Rimowa attaches";
  const STANLEY: string = "Stanley STST1-75520";
  const NIOSH: string = "NIOSH 94-110 optimal handle";
  const LONGCHAMP: string = "Longchamp Le Pliage M";
  const TNF: string = "The North Face Base Camp Duffel M";
  const inch: number = AutoMovieArchetypeUnits.INCH;
  const findings: string[] = archetypeBandSweep([
    row(
      "briefcase width",
      0.415,
      0.452,
      ATTACHE,
      (s: number): number =>
        archetypeExtent(bag("briefcase", s), "x", ["body"]).size,
    ),
    row(
      "briefcase height",
      0.35,
      0.394,
      ATTACHE,
      (s: number): number =>
        archetypeExtent(bag("briefcase", s), "y", ["body"]).size,
    ),
    row(
      "briefcase depth",
      0.085,
      0.147,
      ATTACHE,
      (s: number): number =>
        archetypeExtent(bag("briefcase", s), "z", ["body"]).size,
    ),
    row(
      "briefcase mass",
      2.3,
      2.95,
      ATTACHE,
      (s: number): number => bag("briefcase", s).body.mass,
    ),
    row(
      "toolbox width",
      0.482,
      0.482,
      STANLEY,
      (s: number): number =>
        archetypeExtent(bag("toolbox", s), "x", ["body"]).size,
    ),
    row(
      "toolbox height",
      0.25,
      0.25,
      STANLEY,
      (s: number): number =>
        archetypeExtent(bag("toolbox", s), "y", ["body"]).size,
    ),
    row(
      "toolbox depth",
      0.254,
      0.254,
      STANLEY,
      (s: number): number =>
        archetypeExtent(bag("toolbox", s), "z", ["body"]).size,
    ),
    row(
      "toolbox mass",
      1.5,
      1.5,
      STANLEY,
      (s: number): number => bag("toolbox", s).body.mass,
    ),
    row(
      "handbag width",
      0.3,
      0.3,
      LONGCHAMP,
      (s: number): number =>
        archetypeExtent(bag("handbag", s), "x", ["body"]).size,
    ),
    row(
      "handbag height",
      0.28,
      0.28,
      LONGCHAMP,
      (s: number): number =>
        archetypeExtent(bag("handbag", s), "y", ["body"]).size,
    ),
    row(
      "handbag depth",
      0.2,
      0.2,
      LONGCHAMP,
      (s: number): number =>
        archetypeExtent(bag("handbag", s), "z", ["body"]).size,
    ),
    row("handbag drop", 0.11, 0.12, LONGCHAMP, (s: number): number => {
      const made: ReturnType<typeof AutoMovieArchetypeBag.create> = bag(
        "handbag",
        s,
      );
      return (
        archetypeExtent(made, "y", ["handle"]).high -
        archetypeExtent(made, "y", ["body"]).high
      );
    }),
    row(
      "handbag mass",
      0.24,
      0.24,
      LONGCHAMP,
      (s: number): number => bag("handbag", s).body.mass,
    ),
    row(
      "duffel width",
      25 * inch,
      25 * inch,
      TNF,
      (s: number): number =>
        archetypeExtent(bag("duffel", s), "x", ["body"]).size,
    ),
    row(
      "duffel height",
      14 * inch,
      14 * inch,
      TNF,
      (s: number): number =>
        archetypeExtent(bag("duffel", s), "y", ["body"]).size,
    ),
    row(
      "duffel depth",
      14 * inch,
      14 * inch,
      TNF,
      (s: number): number =>
        archetypeExtent(bag("duffel", s), "z", ["body"]).size,
    ),
    row(
      "duffel mass",
      1.62,
      1.62,
      TNF,
      (s: number): number => bag("duffel", s).body.mass,
    ),
    ...(["suitcase", "briefcase", "toolbox", "handbag", "duffel"] as const).map(
      (
        kind: "suitcase" | "briefcase" | "toolbox" | "handbag" | "duffel",
      ): archetypeBandSweep.IRow =>
        row(
          `${kind} handle bar`,
          0.019,
          0.038,
          NIOSH,
          (s: number): number =>
            archetypeExtent(bag(kind, s), "z", ["handle"]).size,
        ),
    ),
  ]);
  for (const seed of [0, 1, 2])
    for (const kind of [
      "suitcase",
      "briefcase",
      "toolbox",
      "duffel",
    ] as const) {
      const made: ReturnType<typeof AutoMovieArchetypeBag.create> = bag(
        kind,
        seed,
      );
      const handle: ReturnType<typeof made.affordance> =
        made.affordance("handle");
      const top: number = archetypeExtent(made, "y", ["body"]).high;
      const bar: ReturnType<typeof archetypeExtent> = archetypeExtent(
        made,
        "y",
        ["handle"],
      );
      if (
        Math.abs(handle.length! - 0.115) > 1e-9 ||
        Math.abs(bar.low - top - 0.05) > 1e-9 ||
        Math.abs(handle.frame.translation.y - (bar.low + bar.high) / 2) > 1e-9
      )
        findings.push(`${kind}@${seed}: the handle is off the NIOSH handle`);
    }
  for (const seed of [0, 1, 2]) {
    const made: ReturnType<typeof AutoMovieArchetypeBag.create> = bag(
      "handbag",
      seed,
    );
    if (
      Math.abs(made.affordance("handle").length! - 0.115) > 1e-9 ||
      Math.abs(
        archetypeExtent(made, "y", ["handle"]).high -
          archetypeExtent(made, "y", ["body"]).high -
          made.dimensions.handleDrop!,
      ) > 1e-9
    )
      findings.push(`handbag@${seed}: the handle is off its drop`);
  }
  assert.deepEqual(
    findings,
    [],
    "the cased and carried bags and their handles stay as cited",
  );
});
