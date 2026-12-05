import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { flintlockHandgunActions } from "./flintlockHandgunActions";
import { radiusHandgunActions } from "./radiusHandgunActions";
import { revolverHandgunActions } from "./revolverHandgunActions";
import { HandgunRecipe } from "./HandgunRecipe";
import { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";

/**
 * A handgun as a film prop: a self-loading pistol, a slide over a frame with a
 * grip, a trigger and sights; a revolver, its hammer cocking and its cylinder
 * turning; or a flintlock pistol with the musket's lock.
 */
export function createHandgunArchetype(
  params: AutoMovieArchetypeHandgun.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHandgun.Affordance,
  AutoMovieArchetypeHandgun.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandgun.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandgun.Dimension>(
      "handgun",
      HandgunRecipe.UNITS,
      seed,
      params,
    );
  const frame: AutoMovieArchetypeHandgun.Frame = params.frame;
  // One of the frame's two read pistols whole, and a GLOCK's sights, which set its sight radius.
  const model: ICreateHandgunModel =
    draw.model<AutoMovieArchetypeHandgun.Model>(
      "model",
      params.model,
      HandgunRecipe.MODELS[frame],
    );
  draw.model<AutoMovieArchetypeHandgun.Sights>(
    "sights",
    params.sights,
    model.name === undefined ? undefined : HandgunRecipe.SIGHTS[model.name],
  );
  draw.dimensions(HandgunRecipe.BANDS[frame], HandgunRecipe.BANDS);
  // A revolver's or a flintlock pistol's sight line, where no maker gives its radius: a revolver's from the top strap's groove to the muzzle, a flintlock's along its barrel, which carries no sights.
  if (frame === "revolver" && draw.values.sightRadius === undefined)
    draw.derive("sightRadius", radiusHandgunActions(draw.values));
  if (frame === "flintlock") draw.derive("sightRadius", draw.values.barrel!);
  const d: Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>> = {
    ...draw.values,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeHandgun.Affordance,
    AutoMovieArchetypeHandgun.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: HandgunRecipe.NAMES[frame],
    draw,
  });
  const loaded: number =
    params.loaded === true ? HandgunRecipe.AMMUNITION[frame] : 0;
  if (frame === "revolver" || frame === "flintlock") {
    if (frame === "revolver") revolverHandgunActions(builder, d);
    else flintlockHandgunActions(builder, d);
    return builder.build(d.mass! + loaded);
  }
  const slide: number = 0.028;
  const top: number = d.height!;
  const under: number = top - slide;
  const rear: number = -0.02;
  const muzzle: number = rear + d.length!;
  const steel: string = "#2c2f33";
  builder.box(
    "grip",
    AutoMovieEngineVector3.create(0.03, under, d.gripDepth!),
    AutoMovieEngineVector3.create(0, under / 2, d.gripDepth! / 2),
    { color: steel, density: 0.5 },
  );
  builder.box(
    "slide",
    AutoMovieEngineVector3.create(d.width!, slide, d.length!),
    AutoMovieEngineVector3.create(0, top - slide / 2, (rear + muzzle) / 2),
    { color: steel },
  );
  builder.box(
    "trigger",
    AutoMovieEngineVector3.create(0.008, 0.02, 0.006),
    AutoMovieEngineVector3.create(0, under - 0.02, d.triggerReach! - 0.003),
    { color: "#55595f" },
  );

  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, under / 2, d.gripDepth! / 2),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: d.gripDepth!,
    length: under,
  });
  builder.affordance({
    id: "trigger",
    kind: "trigger",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, under - 0.02, d.triggerReach!),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    travel: d.triggerTravel!,
    parts: ["trigger"],
  });
  builder.affordance({
    id: "slide",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top - slide / 2, 0.01),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    grip: "power",
    aperture: d.width!,
    travel: HandgunRecipe.RACK,
    parts: ["slide"],
  });
  for (const [id, z] of [
    ["sight", rear + 0.01],
    ["frontSight", rear + 0.01 + d.sightRadius!],
  ] as const)
    builder.affordance({
      id,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, top, z),
      ),
      extent: null,
      rides: "slide",
    });
  builder.affordance({
    id: "muzzle",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top - slide / 2, muzzle),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "magazine",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, d.gripDepth! / 2),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass! + loaded);
}

interface ICreateHandgunModel {
  name: AutoMovieArchetypeHandgun.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>
  >;
}
