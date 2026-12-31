import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { measureQuadruped } from "./measureQuadruped";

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
): Required<Pick<IAutoMovieModelDeclaration, "parts" | "connections" | "fits">> {
  const { ears, jaw, lip, nostrils } = body.head;
  const ofHeight = (share: IAutoMovieModelDeclaration.IExpression<string>) => MEASURE.times(share, withers);
  const radius = measureQuadruped(body.head.radius, withers);
  const color: string = body.colors.coat;
  const weightless: Pick<IAutoMovieModelElement, "density" | "share"> =
    body.mass === undefined ? { density: 0 } : { share: 0 };
  const parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string>[] = [];
  const connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, string>[] = [];
  const fits: IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, string>[] = [];

  if (ears !== undefined) {
    const width = ofHeight(ears.width);
    const thickness = ofHeight(ears.plateThickness);
    const poll: IAutoMovieModelAnchor = { part: "head", align: { y: "min" } };
    // So deep that the corners of the plate's foot stay in the skull: the head's
    // radius less half the foot's diagonal.
    const depth = {
      operator: "-",
      left: radius,
      right: { operator: "/", left: { dimension: "earDiagonal" }, right: 2 },
    } as const;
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
              x: MEASURE.times(side, ears.direction.x),
            },
          },
        },
        child: { part: id, align: { y: "min" } },
      });
    }
    fits.push({
      parts: ["head", "leftEar", "rightEar"],
      depth: scaled(0.5, quantity("earDiagonal")),
    });
  }
  if (jaw !== undefined) {
    // The jaw touches the head's surface from within, below its axis.
    const below = {
      offset: { z: radius },
      reach: { z: scaled(MEASURE.times(-1, jaw.radius), radius) },
    };
    parts.push({
      ...weightless,
      id: "jaw",
      color,
      shape: {
        type: "strut",
        radius: scaled(jaw.radius, radius),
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
    fits.push({
      parts: ["head", "jaw"],
      depth: scaled(MEASURE.times(2, jaw.radius), radius),
    });
  }
  if (lip !== undefined) {
    const above = {
      offset: { z: scaled(-1, radius) },
      reach: { z: scaled(lip.radius, radius) },
    };
    parts.push({
      ...weightless,
      id: "lip",
      color,
      shape: {
        type: "strut",
        radius: scaled(lip.radius, radius),
        round: true,
        from: {
          part: "head",
          align: { y: { share: lip.root } },
          ...above,
        },
        to: { part: "head", align: { y: "max" }, ...above },
      },
    });
    fits.push({
      parts: ["head", "lip"],
      depth: scaled(MEASURE.times(2, lip.radius), radius),
    });
  }
  if (nostrils !== undefined) {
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
          radius: scaled(nostrils.radius, radius),
        },
      });
      connections.push({
        parent: {
          part: "head",
          align: { y: "max" },
          facing: {
            out: {
              x: side,
              y: MEASURE.less(1, nostrils.back),
              z: 0,
            },
            along: "z",
          },
          reach: {
            y: difference(radius, scaled(nostrils.radius, radius)),
          },
        },
        child: { part: id },
      });
    }
    fits.push({
      parts: ["head", "leftNostril", "rightNostril"],
      depth: scaled(MEASURE.times(2, nostrils.radius), radius),
    });
  }
  return { parts, connections, fits };
}
