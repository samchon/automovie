import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeSword } from "../AutoMovieArchetypeSword";
import "../constants/SWORD_BANDS";
import "../constants/SWORD_MODELS";
import { SwordRecipe } from "./SwordRecipe";
import "./createSwordShapes";

/*
 * A blade held by its hilt: a longsword, an arming sword, a sabre, a katana, a
 * rapier, a dagger or a knife.
 *
 * The weapon stands along `+Y` with its point up and the blade's shoulder,
 * where the guard sits, at the origin; the hilt hangs below. The true edge
 * faces `+Z` and the flats face `+X` and `-X`. A sabre's and a katana's blade
 * curves back toward `-Z`, so the edge is the outside of the curve, and
 * `bladeLength` is the straight line from the shoulder to the point. The blade
 * is `SEGMENTS` flat boxes, each a declared part `blade-<k>` from the guard
 * out, so a contact names the part of the blade that met: the low numbers are
 * the strong, the high the weak.
 *
 * Mass and balance are cited, not derived: the parts carry mass shares that put
 * the centre of mass at the drawn `balance` above the guard, the hilt's parts
 * taking what the blade's taper leaves. `properties` gives the centre and the
 * inertia, and `moment` the inertia about the grip that a cut works against.
 * Parameter params: The kind, the model where the kind has read models, and any
 * dimension the author fixes.
 * Parameter seed: The seed that picks the model left free and draws every dimension
 * left free inside its band; absent, the first model and the middle of each
 * band.
 * Returns: The weapon.
 * For a model not of the kind, a fixed
 * dimension outside its band, or one the model gives.
 */
export function createSword(
  params: AutoMovieArchetypeSword.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSword.Affordance,
  AutoMovieArchetypeSword.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSword.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSword.Dimension>(
      "sword",
      SwordRecipe.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeSword.Kind = params.kind;
  // A longsword or an arming sword is one of its maker's swords whole, a sabre one of its pattern's two weights; the rest are drawn in their bands.
  const model: ICreateSwordModel = draw.model<AutoMovieArchetypeSword.Model>(
    "model",
    params.model,
    SwordRecipe.MODELS[kind],
  );
  const drawn: Partial<Record<AutoMovieArchetypeSword.Dimension, number>> = {
    ...draw.dimensions(SwordRecipe.BANDS[kind], SwordRecipe.BANDS),
    ...model.figures,
  };
  const d: Record<AutoMovieArchetypeSword.Dimension, number> = {
    bladeLength: drawn.bladeLength!,
    bladeWidth: drawn.bladeWidth!,
    hiltLength: drawn.hiltLength!,
    balance: drawn.balance!,
    mass: drawn.mass!,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSword.Affordance,
    AutoMovieArchetypeSword.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: SwordRecipe.NAMES[kind],
    draw,
  });
  const shape: AutoMovieArchetypeSword.IShape = SwordRecipe.SHAPES[kind];

  // The blade's centre line: straight, or a parabola swept back toward -Z whose chord is the blade length.
  const rise: number = Math.sqrt(
    d.bladeLength * d.bladeLength - shape.curve * shape.curve,
  );
  function along(s: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.create(0, rise * s, -shape.curve * s * s);
  }
  function taper(s: number): number {
    return 1 - (1 - SwordRecipe.TAPER) * s;
  }
  const weights: number[] = [];
  const centres: IAutoMovieVector3[] = [];
  for (let k: number = 0; k < SwordRecipe.SEGMENTS; k++) {
    const from: IAutoMovieVector3 = along(k / SwordRecipe.SEGMENTS);
    const to: IAutoMovieVector3 = along((k + 1) / SwordRecipe.SEGMENTS);
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
    const middle: number = taper((k + 0.5) / SwordRecipe.SEGMENTS);
    weights.push(AutoMovieEngineVector3.length(span) * middle * middle);
    centres.push(
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(from, to), 0.5),
    );
  }

  // The hilt under the guard: guard, grip, pommel.
  const grip: number = d.hiltLength - SwordRecipe.GUARD - 2 * shape.pommel;
  const hilt: readonly IAutoMovieVector3[] = [
    AutoMovieEngineVector3.create(0, -SwordRecipe.GUARD / 2, 0),
    AutoMovieEngineVector3.create(0, -SwordRecipe.GUARD - grip / 2, 0),
    AutoMovieEngineVector3.create(0, -d.hiltLength + shape.pommel, 0),
  ];

  // The hilt's share of the mass is the one that balances the blade at the cited point above the guard.
  const total: number = weights.reduce((a: number, b: number): number => a + b);
  const blade: number =
    centres.reduce(
      (sum: number, c: IAutoMovieVector3, k: number): number =>
        sum + c.y * weights[k]!,
      0,
    ) / total;
  const low: number =
    hilt[0]!.y * shape.hilt[0] +
    hilt[1]!.y * shape.hilt[1] +
    hilt[2]!.y * shape.hilt[2];
  const heavy: number = (blade - d.balance) / (blade - low);

  for (let k: number = 0; k < SwordRecipe.SEGMENTS; k++) {
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      along((k + 1) / SwordRecipe.SEGMENTS),
      along(k / SwordRecipe.SEGMENTS),
    );
    const middle: number = taper((k + 0.5) / SwordRecipe.SEGMENTS);
    builder.box(
      `blade-${k + 1}`,
      AutoMovieEngineVector3.create(
        SwordRecipe.THICKNESS * middle,
        AutoMovieEngineVector3.length(span),
        d.bladeWidth * middle,
      ),
      centres[k]!,
      {
        color: "#c9ccd1",
        share: ((1 - heavy) * weights[k]!) / total,
        rotation: AutoMovieEngineMath.rotationBetween(
          { x: 0, y: 1, z: 0 },
          span,
        ),
      },
    );
  }
  if (shape.disc)
    builder.rod(
      "guard",
      shape.guard / 2,
      AutoMovieEngineVector3.create(0, -SwordRecipe.GUARD, 0),
      AutoMovieEngineVector3.create(0, 0, 0),
      { color: "#3a3a3a", share: heavy * shape.hilt[0] },
    );
  else
    builder.box(
      "guard",
      AutoMovieEngineVector3.create(
        kind === "rapier" ? shape.guard / 2 : 0.012,
        SwordRecipe.GUARD,
        shape.guard,
      ),
      hilt[0]!,
      { color: "#8a8d91", share: heavy * shape.hilt[0] },
    );
  builder.rod(
    "grip",
    SwordRecipe.GRIP / 2,
    AutoMovieEngineVector3.create(0, -SwordRecipe.GUARD - grip, 0),
    AutoMovieEngineVector3.create(0, -SwordRecipe.GUARD, 0),
    { color: "#4a3324", share: heavy * shape.hilt[1] },
  );
  builder.ball("pommel", shape.pommel, hilt[2]!, {
    color: "#8a8d91",
    share: heavy * shape.hilt[2],
  });

  // The hand or hands on the grip, taken from the back with the blade leaving the thumb's side; reversed, it leaves the little finger's.
  for (const [id, sign] of [
    ["grip", 1],
    ["reverseGrip", -1],
  ] as const) {
    if (id === "reverseGrip" && !shape.reverse) continue;
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        hilt[1]!,
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, sign, 0),
      ),
      extent: null,
      grip: shape.hands === 2 ? "two-hand" : "power",
      aperture: SwordRecipe.GRIP,
      length: grip,
    });
  }

  // The edges at the middle of the blade, each facing the way it cuts; the flat that takes a parry; the point.
  const middle: IAutoMovieVector3 = along(0.5);
  const half: number = (d.bladeWidth * taper(0.5)) / 2;
  const chord: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    along(1),
    along(0),
  );
  for (const [id, sign] of [
    ["edge", 1],
    ["falseEdge", -1],
  ] as const) {
    if (id === "falseEdge" && !shape.double) continue;
    builder.affordance({
      id,
      kind: "ledge",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, middle.y, middle.z + sign * half),
        AutoMovieEngineVector3.create(0, 0, sign),
        chord,
      ),
      extent: null,
      length: d.bladeLength,
    });
  }
  builder.affordance({
    id: "flat",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        (SwordRecipe.THICKNESS * taper(0.5)) / 2,
        middle.y,
        middle.z,
      ),
      AutoMovieEngineVector3.create(1, 0, 0),
      chord,
    ),
    extent: null,
    width: d.bladeLength,
    depth: 2 * half,
  });
  builder.affordance({
    id: "point",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      along(1),
      chord,
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}

interface ICreateSwordModel {
  figures: Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>;
}
