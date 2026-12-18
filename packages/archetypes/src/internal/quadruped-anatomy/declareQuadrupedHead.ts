import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { scaleQuadrupedMeasure } from "./scaleQuadrupedMeasure";
import { sumQuadrupedMeasures } from "./sumQuadrupedMeasures";


/**
 * The parts of the head besides its own bar: the ear plates and, inside the
 * head, the jaw, the upper lip and the nostrils.
 *
 * The three inner parts touch the head's surface from within, so the closed
 * mouth keeps the head's outline and they carry no weight beside it. Each ear
 * plate leaves the skull 45 degrees out from the poll.
 */
export function declareQuadrupedHead(
  body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>,
  withers: number,
): Required<Pick<IAutoMovieModelDeclaration, "parts" | "connections">> {
  const { ears, jaw, lip, nostrils } = body.head;
  const ofHeight = (share: number): number =>
    scaleQuadrupedMeasure(share, withers);
  const radius: number = ofHeight(body.head.radius);
  const color: string = body.colors.coat;
  const weightless: Pick<IAutoMovieModelElement, "density" | "share"> =
    body.mass === undefined ? { density: 0 } : { share: 0 };
  const parts: IAutoMovieModelElement[] = [];
  const connections: IAutoMovieModelConnection[] = [];

  if (ears !== undefined) {
    const width: number = ofHeight(ears.width);
    const thickness: number = ofHeight(ears.plateThickness);
    const poll: IAutoMovieModelAnchor = { part: "head", align: { y: "min" } };
    // So deep that the corners of the plate's foot stay in the skull: the head's
    // radius less half the foot's diagonal.
    const diagonal: number = AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { width: 2 } },
          { factor: 1, powers: { thickness: 2 } },
        ],
      },
      { width, thickness },
    );
    const depth: number = AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { radius: 1 } },
          { factor: -0.5, powers: { diagonal: 0.5 } },
        ],
      },
      { radius, diagonal },
    );
    for (const [id, side] of [
      ["leftEar", 1],
      ["rightEar", -1],
    ] as const) {
      parts.push({
        id,
        color,
        shape: {
          type: "box",
          width,
          height: ofHeight(ears.length),
          depth: thickness,
        },
      });
      connections.push({
        parent: {
          part: "head",
          cast: {
            from: poll,
            toward: { x: side, y: 1, z: 0 },
            stop: { distance: depth, from: poll },
          },
          axes: "model",
          facing: {
            out: {
              ...ears.direction,
              x: scaleQuadrupedMeasure(ears.direction.x, side),
            },
          },
        },
        child: { part: id, align: { y: "min" } },
      });
    }
  }
  if (jaw !== undefined) {
    // The jaw touches the head's surface from within, below its axis.
    const below = {
      offset: { z: radius },
      reach: { z: scaleQuadrupedMeasure(-jaw.radius, radius) },
    };
    parts.push({
      ...weightless,
      id: "jaw",
      color,
      shape: {
        type: "strut",
        radius: scaleQuadrupedMeasure(jaw.radius, radius),
        round: true,
        // The hinge is a share of the head's own length.
        from: {
          part: "head",
          align: { y: { share: jaw.hinge } },
          ...below,
        },
        to: { part: "head", align: { y: "max" }, ...below },
      },
    });
  }
  if (lip !== undefined) {
    const above = {
      offset: { z: scaleQuadrupedMeasure(radius, -1) },
      reach: { z: scaleQuadrupedMeasure(lip.radius, radius) },
    };
    parts.push({
      ...weightless,
      id: "lip",
      color,
      shape: {
        type: "strut",
        radius: scaleQuadrupedMeasure(lip.radius, radius),
        round: true,
        from: {
          part: "head",
          align: { y: { share: lip.root } },
          ...above,
        },
        to: { part: "head", align: { y: "max" }, ...above },
      },
    });
  }
  if (nostrils !== undefined)
    for (const [id, side] of [
      ["leftNostril", 1],
      ["rightNostril", -1],
    ] as const) {
      parts.push({
        ...weightless,
        id,
        color,
        shape: {
          type: "sphere",
          radius: scaleQuadrupedMeasure(nostrils.radius, radius),
        },
      });
      connections.push({
        parent: {
          part: "head",
          align: { y: "max" },
          facing: {
            out: {
              x: side,
              y: sumQuadrupedMeasures([1, 1], [-1, nostrils.back]),
              z: 0,
            },
            along: "z",
          },
          reach: {
            y: sumQuadrupedMeasures(
              [1, radius],
              [-1, scaleQuadrupedMeasure(nostrils.radius, radius)],
            ),
          },
        },
        child: { part: id },
      });
    }
  return { parts, connections };
}
