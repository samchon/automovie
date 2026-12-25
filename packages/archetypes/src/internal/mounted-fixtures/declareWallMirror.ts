import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { extrudedPart } from "../device-parts/extrudedPart";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";

/** A glass in an open frame on the wall at `z = 0`, both facing `+Z`. */
export function declareWallMirror(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeMirror.IKindParams<"wall">,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMirror.Affordance, Dimension> {
  const colors = { ...FIXTURE_COLORS.wallMirror, ...params.colors };
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const border = scaled(2, quantity<Dimension>("frame"));
  const across = difference(width, border);
  const up = difference(height, border);
  return {
    type: "model",
    id: params.id ?? "mirror",
    location: params.location,
    draw,
    name: "wall mirror",
    parts: [
      extrudedPart<Dimension>(
        "frame",
        rectangleOutline<Dimension>(width, height),
        quantity<Dimension>("offset"),
        colors.frame,
        [rectangleOutline<Dimension>(across, up)],
      ),
      {
        id: "glass",
        color: colors.glass,
        roughness: 0.05,
        shape: {
          type: "box",
          width: across,
          height: up,
          depth: quantity<Dimension>("glass"),
        },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            y: difference(
              quantity<Dimension>("bottom"),
              quantity<Dimension>("frame"),
            ),
          },
        },
        child: { part: "frame", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "frame", align: { y: "center", z: "max" } },
        child: { part: "glass", align: { z: "max" } },
      },
    ],
    sites: touching([
      {
        id: "face",
        at: {
          part: "glass",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: across,
        depth: up,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "glass",
    },
  };
}

type Dimension = AutoMovieArchetypeMirror.Dimension;
