import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";
import { BowRecipe } from "../stage-prop-geometry/BowRecipe";
import { bowLimbs } from "../stage-prop-geometry/bowLimbs";

/**
 * Build a crossbow lying on its stock on the producer's builder: the stock
 * along `+Z` from the butt at the origin, its top the bolt's groove, the bow
 * across its fore-end, the string drawn back toward the butt by the cranequin's
 * crank, and the trigger and stirrup, each placed from `createBow.CROSSBOW`.
 * Parameter builder: The bow under construction.
 * Parameter d: The drawn dimensions.
 * Returns: The crossbow.
 */
export function buildCrossbow(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBow.Affordance,
    AutoMovieArchetypeBow.Dimension
  >,
  d: Partial<Record<AutoMovieArchetypeBow.Dimension, number>>,
): AutoMovieArchetype<
  AutoMovieArchetypeBow.Affordance,
  AutoMovieArchetypeBow.Dimension
> {
  const top: number = BowRecipe.CROSSBOW.fore;
  const nut: number = BowRecipe.CROSSBOW.stock - BowRecipe.CROSSBOW.nut;
  const rest: number = nut + BowRecipe.CROSSBOW.rest;
  const centre: ReturnType<typeof AutoMovieEngineVector3.create> =
    AutoMovieEngineVector3.create(0, top, rest + d.brace!);
  const half: number = d.length! / 2;
  const limb: number = Math.hypot(half, d.brace!);
  const r: number = BowRecipe.CROSSBOW.thickness / 2;

  // The stock, a box of its fore-end's section, the groove its top: the butt-stock from the butt to the nut and the fore-stock from the nut to the fore-end, which the bow hand holds.
  builder.box(
    "stock",
    AutoMovieEngineVector3.create(d.depth!, top, nut),
    AutoMovieEngineVector3.create(0, top / 2, nut / 2),
    {
      color: "#7a5230",
      surface: "wood",
    },
  );
  const fore: number = (nut + BowRecipe.CROSSBOW.stock) / 2;
  builder.box(
    "foreStock",
    AutoMovieEngineVector3.create(d.depth!, top, BowRecipe.CROSSBOW.nut),
    AutoMovieEngineVector3.create(0, top / 2, fore),
    {
      color: "#7a5230",
      surface: "wood",
    },
  );
  // The bow's two halves, straight from its centre to its tips, braced level with the string at rest.
  for (const [id, sign] of [
    ["upperLimb", 1],
    ["lowerLimb", -1],
  ] as const)
    builder.rod(
      id,
      r,
      centre,
      AutoMovieEngineVector3.create(sign * half, top, rest),
      {
        color: "#55595f",
        surface: "steel",
      },
    );
  builder.ball(
    "nockingPoint",
    BowRecipe.STRING,
    AutoMovieEngineVector3.create(0, top, rest),
    {
      color: "#c9a227",
    },
  );
  builder.rod(
    "trigger",
    BowRecipe.CROSSBOW.triggerDiameter / 2,
    AutoMovieEngineVector3.create(0, 0, nut),
    AutoMovieEngineVector3.create(0, 0, nut - BowRecipe.CROSSBOW.trigger),
    { color: "#55595f", surface: "steel" },
  );
  builder.box(
    "stirrup",
    AutoMovieEngineVector3.create(
      BowRecipe.CROSSBOW.stirrup,
      r,
      BowRecipe.CROSSBOW.stirrup,
    ),
    AutoMovieEngineVector3.create(
      0,
      top,
      BowRecipe.CROSSBOW.stock + BowRecipe.CROSSBOW.stirrup / 2,
    ),
    { color: "#55595f", surface: "steel" },
  );

  // The cranequin's crank turns its full count to bring the string its travel, which the string follows by that ratio, and the bow's halves follow the string.
  builder.affordance({
    id: "crank",
    kind: "crank",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        d.depth! / 2,
        top,
        nut - BowRecipe.CROSSBOW.axle,
      ),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    radius: BowRecipe.CROSSBOW.handle,
    travel: BowRecipe.CROSSBOW.turns * 360,
  });
  builder.affordance({
    id: "string",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top, rest),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    travel: BowRecipe.CROSSBOW.travel,
    parts: ["nockingPoint"],
    follows: {
      type: "ratio",
      id: "crank",
      ratio: BowRecipe.CROSSBOW.travel / (BowRecipe.CROSSBOW.turns * 360),
    },
  });
  builder.affordance({
    id: "nock",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top, rest),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    rides: "string",
  });
  const table: IAutoMovieAffordanceCoupling.IPoint[] = bowLimbs(
    half,
    d.brace!,
    BowRecipe.CROSSBOW.travel,
  ).map(
    ([leader, follower]: [
      number,
      number,
    ]): IAutoMovieAffordanceCoupling.IPoint => ({
      leader,
      follower,
    }),
  );
  for (const [id, sign] of [
    ["upperLimb", 1],
    ["lowerLimb", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        centre,
        AutoMovieEngineVector3.create(0, sign, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      travel: table[table.length - 1]!.follower,
      parts: [id],
      follows: { type: "table", id: "string", table },
    });
  for (const [id, part] of [
    ["string-upper", "upperLimb"],
    ["string-lower", "lowerLimb"],
  ] as const)
    builder.span(
      id,
      { type: "part", part, at: AutoMovieEngineVector3.create(0, limb / 2, 0) },
      { type: "affordance", affordance: "nock" },
      BowRecipe.STRING,
      { color: "#e8e1cf" },
    );
  // Both hands close across the stock's width, at separate positions along it.
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        top / 2,
        nut - BowRecipe.CROSSBOW.trigger,
      ),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: d.depth!,
  });
  builder.affordance({
    id: "foreEnd",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top / 2, fore),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: d.depth!,
    length: BowRecipe.CROSSBOW.nut,
  });
  builder.affordance({
    id: "rail",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      centre,
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "rest",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top, (nut + centre.z) / 2),
    ),
    extent: null,
    width: d.depth!,
    depth: centre.z - nut,
  });
  builder.affordance({
    id: "butt",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    width: top,
    depth: d.depth!,
  });
  builder.affordance({
    id: "trigger",
    kind: "trigger",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        -BowRecipe.CROSSBOW.triggerDiameter / 2,
        nut - BowRecipe.CROSSBOW.trigger / 2,
      ),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    travel: BowRecipe.CROSSBOW.release,
    parts: ["trigger"],
  });
  builder.affordance({
    id: "stirrup",
    kind: "stirrup",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        top + r / 2,
        BowRecipe.CROSSBOW.stock + BowRecipe.CROSSBOW.stirrup / 2,
      ),
    ),
    extent: null,
    width: BowRecipe.CROSSBOW.stirrup,
  });
  return builder.build(d.mass!, { rests: "wood" });
}
