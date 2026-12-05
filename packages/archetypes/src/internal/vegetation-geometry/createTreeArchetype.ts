import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";

/** A standing tree: a mature white oak or an old-growth Douglas-fir. */
export function createTreeArchetype(
  params: AutoMovieArchetypeTree.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTree.Affordance,
  AutoMovieArchetypeTree.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTree.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTree.Dimension>(
      "tree",
      AutoMovieArchetypeTree.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeTree.Kind = params.kind;
  const d: Record<AutoMovieArchetypeTree.TreeDimension, number> =
    draw.dimensions(AutoMovieArchetypeTree.BANDS[kind]);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeTree.Affordance,
    AutoMovieArchetypeTree.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "wood",
    id: params.id,
    name: kind === "whiteOak" ? "white oak" : "Douglas-fir",
    draw,
  });

  // The green mass from the diameter in centimetres, and the trunk's share: its stem wood and bark.
  const dbh: number = d.dbh / AutoMovieArchetypeUnits.CENTIMETRE;
  const equation: AutoMovieArchetypeTree.IEquation =
    AutoMovieArchetypeTree.JENKINS[kind];
  const dry: number = Math.exp(equation.b0 + equation.b1 * Math.log(dbh));
  function ratio(component: readonly [number, number]): number {
    return Math.exp(component[0] + component[1] / dbh);
  }
  const trunk: number = ratio(equation.stemWood) + ratio(equation.stemBark);

  // The trunk to the crown base, and the crown above it.
  const base: number = d.height * d.crownBase;
  const r: number = d.dbh / 2;
  builder.rod(
    "trunk",
    r,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, base, 0),
    {
      color: "#6b4a2b",
      share: trunk,
    },
  );
  // Lower branches, when asked for: drawn after every other dimension on their own streams.
  const count: number = AutoMovieArchetypeTree.branchCount(params.branches);
  let crown: number = 1 - trunk;
  if (count > 0) {
    const b: Record<AutoMovieArchetypeTree.BranchDimension, number> =
      draw.dimensions(AutoMovieArchetypeTree.BRANCH_BANDS);
    const rb: number = b.branchDiameter / 2;
    const strength: number = AutoMovieArchetypeTree.RUPTURE[kind];
    for (let k: number = 0; k < count; k++) {
      const turn: number =
        (k * AutoMovieArchetypeTree.DIVERGENCE * Math.PI) / 180;
      const dir: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        Math.sin(turn),
        0,
        Math.cos(turn),
      );
      const side: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        dir.z,
        0,
        -dir.x,
      );
      const h: number = b.branchHeight + k * b.branchGap;
      const share: number =
        (trunk * (rb * rb * (r + b.branchLength))) / (r * r * base);
      crown -= share;
      builder.rod(
        `branch${k}`,
        rb,
        AutoMovieEngineVector3.create(0, h, 0),
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.create(0, h, 0),
          AutoMovieEngineVector3.scale(dir, r + b.branchLength),
        ),
        { color: "#6b4a2b", share },
      );
      // The bar along the branch from the trunk face out, its load at the frame half its length out.
      builder.affordance({
        id: `branch${k}`,
        kind: "bar",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.create(0, h, 0),
            AutoMovieEngineVector3.scale(dir, r + b.branchLength / 2),
          ),
          AutoMovieEngineVector3.create(0, 1, 0),
          dir,
        ),
        extent: null,
        length: b.branchLength,
        radius: rb,
        load: AutoMovieArchetypeTree.cantilever(
          strength,
          b.branchDiameter,
          b.branchLength / 2,
        ),
      });
      // The seat astride the branch, facing out along it.
      builder.affordance({
        id: `seat${k}`,
        kind: "seat",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.create(0, h + rb, 0),
            AutoMovieEngineVector3.scale(
              dir,
              r + AutoMovieArchetypeTree.SEAT_OUT,
            ),
          ),
          AutoMovieEngineVector3.create(0, 1, 0),
          side,
        ),
        extent: null,
        astride: true,
        width: b.branchDiameter,
        depth: AutoMovieArchetypeTree.SEAT_OUT,
        load: AutoMovieArchetypeTree.cantilever(
          strength,
          b.branchDiameter,
          AutoMovieArchetypeTree.SEAT_OUT,
        ),
      });
    }
    // The bole, a vertical bar from the ground to the crown base, for hugging and the feet.
    builder.affordance({
      id: "bole",
      kind: "bar",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, base / 2, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      length: base,
      radius: r,
    });
  }
  builder.affordance({
    id: "trunk",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeTree.BREAST_HEIGHT,
        r,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.ball(
    "crown",
    (d.height - base) / 2,
    AutoMovieEngineVector3.create(0, (base + d.height) / 2, 0),
    {
      color: "#4f6b3a",
      share: crown,
    },
  );
  return builder.build(dry * (1 + d.moisture));
}
