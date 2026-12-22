import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";

type Dimension = AutoMovieArchetypeSwitch.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * A wall plate with a rocker or a round button standing on it, pressed in. The
 * plate's margin and both thicknesses are authored.
 */
export function declareSwitch(
  kind: AutoMovieArchetypeSwitch.Kind,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSwitch.Affordance, Dimension> {
  const rocker: boolean = kind === "rocker";
  const out = { x: 0, y: 0, z: 1 } as const;
  const height: Quantity = { dimension: "height" };
  const size: Quantity = { dimension: "size" };
  const width: Quantity = { dimension: "width" };
  // The plate stands 15 mm past the face on every side.
  const plateWidth: Quantity = { operator: "+", left: width, right: 0.03 };
  const plateHeight: Quantity = { operator: "+", left: size, right: 0.03 };
  const radius: Quantity = { operator: "*", left: size, right: 0.5 };
  return {
    type: "model",
    location,
    id: id ?? (rocker ? "rocker" : "button"),
    name: rocker ? "light switch" : "call button",
    draw,
    parts: [
      {
        id: "plate",
        color: "#e9e6df",
        shape: {
          type: "box",
          width: plateWidth,
          height: plateHeight,
          depth: 0.004,
        },
      },
      rocker
        ? {
            id: "face",
            color: "#f7f5f0",
            shape: { type: "box", width, height: size, depth: 0.006 },
          }
        : {
            id: "face",
            color: "#c9ccd1",
            shape: {
              type: "strut",
              radius,
              from: { part: "plate", align: { z: "max" } },
              to: { part: "plate", align: { z: "max" }, offset: { z: 0.006 } },
            },
          },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "plate", align: { z: "min" } },
      },
      ...(rocker
        ? [
            {
              parent: { part: "plate", align: { z: "max" as const } },
              child: { part: "face", align: { z: "min" as const } },
            },
          ]
        : []),
    ],
    joints: [
      {
        id: "press",
        kind: "button",
        at: {
          part: "plate",
          align: { z: "max" },
          offset: { z: 0.006 },
          facing: { out },
        },
        travel: { dimension: "travel" },
        carries: ["face"],
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
}
