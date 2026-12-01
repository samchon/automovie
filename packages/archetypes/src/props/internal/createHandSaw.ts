import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeHandSaw } from "../AutoMovieArchetypeHandSaw";
import { HandToolDraw } from "./HandToolDraw";

/*
 * Hand saw with a blade ledge and a grip across its heel.
 * Parameter params: The optional scene ID and any fixed free dimension in metres or
 * kilograms.
 * Parameter seed: The seed for the recorded recipe. Without a seed, the draw uses
 * the original defaults.
 * Returns: The model with its named contact frames in model space.
 * When the model or a fixed parameter lies
 * outside its admitted recipe.
 */
export function createHandSaw(
  params: Pick<
    HandToolDraw.IParams,
    "id" | "length" | "gripDiameter" | "mass" | "blade"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHandSaw.Affordance,
  AutoMovieArchetypeHandSaw.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof HandToolDraw.prepare<AutoMovieArchetypeHandSaw.Affordance>
  > = HandToolDraw.prepare<AutoMovieArchetypeHandSaw.Affordance>(
    "saw",
    params,
    seed,
  );
  const length: number = d.length!;
  const radius: number = d.gripDiameter! / 2;

  const handle: number = length - d.blade!;
  // A saw's grip runs across its heel, square to the line from the grip to
  // the tooth line's middle (the hang), so the fist thrusts along that line.
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    handle / 2,
    0,
  );
  const toTeeth: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.create(
      0,
      handle + d.blade! / 2,
      HandToolDraw.BLADE_DEPTH / 2,
    ),
    centre,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.create(0, -toTeeth.z, toTeeth.y),
  );
  builder.rod(
    "handle",
    radius,
    AutoMovieEngineVector3.subtract(
      centre,
      AutoMovieEngineVector3.scale(across, HandToolDraw.GRIP / 2),
    ),
    AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineVector3.scale(across, HandToolDraw.GRIP / 2),
    ),
    { color: "#8a5a35" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      centre,
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.scale(across, -1),
    ),
    extent: null,
    grip: "power",
    aperture: 2 * radius,
    length: HandToolDraw.GRIP,
  });

  builder.box(
    "blade",
    AutoMovieEngineVector3.create(0.001, d.blade!, HandToolDraw.BLADE_DEPTH),
    AutoMovieEngineVector3.create(0, handle + d.blade! / 2, 0),
    { color: "#b9bcc0", density: 11 },
  );
  // The heel cheeks close the rigid loop between the grip and the blade root.
  const heelRadius: number = radius / 2;
  const heelReach: number = HandToolDraw.GRIP / 2 - radius;
  for (const [part, side] of [
    ["heelFront", 1],
    ["heelBack", -1],
  ] as const)
    builder.rod(
      part,
      heelRadius,
      AutoMovieEngineVector3.addScaled(centre, across, side * heelReach),
      AutoMovieEngineVector3.create(
        0,
        handle + heelRadius,
        (side * HandToolDraw.BLADE_DEPTH) / 3,
      ),
      { color: "#8a5a35" },
    );
  builder.affordance({
    id: "face",
    kind: "ledge",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        handle + d.blade! / 2,
        HandToolDraw.BLADE_DEPTH / 2,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    length: d.blade!,
  });
  return builder.build(d.mass!);
}
