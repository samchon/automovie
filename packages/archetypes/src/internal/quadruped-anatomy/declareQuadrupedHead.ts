import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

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
  const { nose, ears, jaw, lip, nostrils } = body.head;
  const radius: number = body.head.radius * withers;
  const length: number =
    ("length" in nose ? nose.length : Math.hypot(nose.drop, nose.ahead)) *
    withers;
  const color: string = body.colors.coat;
  const weightless: Pick<IAutoMovieModelElement, "density" | "share"> =
    body.mass === undefined ? { density: 0 } : { share: 0 };
  const parts: IAutoMovieModelElement[] = [];
  const connections: IAutoMovieModelConnection[] = [];

  if (ears !== undefined) {
    const width: number = ears.width * withers;
    const thickness: number = ears.plateThickness * withers;
    const poll: IAutoMovieModelAnchor = { part: "head", align: { y: "min" } };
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
          height: ears.length * withers,
          depth: thickness,
        },
      });
      connections.push({
        parent: {
          part: "head",
          // So deep that the corners of the plate's foot stay in the skull.
          cast: {
            from: poll,
            toward: { x: side, y: 1, z: 0 },
            stop: {
              distance: radius - Math.hypot(width, thickness) / 2,
              from: poll,
            },
          },
          axes: "model",
          facing: { out: { ...ears.direction, x: side * ears.direction.x } },
        },
        child: { part: id, align: { y: "min" } },
      });
    }
  }
  if (jaw !== undefined) {
    const below: number = (1 - jaw.radius) * radius;
    parts.push({
      ...weightless,
      id: "jaw",
      color,
      shape: {
        type: "strut",
        radius: jaw.radius * radius,
        round: true,
        from: {
          part: "head",
          align: { y: "min" },
          offset: { y: jaw.hinge * length, z: below },
        },
        to: { part: "head", align: { y: "max" }, offset: { z: below } },
      },
    });
  }
  if (lip !== undefined) {
    const above: number = (1 - lip.radius) * radius;
    parts.push({
      ...weightless,
      id: "lip",
      color,
      shape: {
        type: "strut",
        radius: lip.radius * radius,
        round: true,
        from: {
          part: "head",
          align: { y: "min" },
          offset: { y: lip.root * length, z: -above },
        },
        to: { part: "head", align: { y: "max" }, offset: { z: -above } },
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
        shape: { type: "sphere", radius: nostrils.radius * radius },
      });
      connections.push({
        parent: {
          part: "head",
          align: { y: "max" },
          facing: {
            out: { x: side, y: 1 - nostrils.back, z: 0 },
            along: "z",
          },
          reach: { y: (1 - nostrils.radius) * radius },
        },
        child: { part: id },
      });
    }
  return { parts, connections };
}
