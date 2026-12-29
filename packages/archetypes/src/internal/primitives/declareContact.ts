import type { AutoMovieArchetypeContact as Contact } from "../../primitives/AutoMovieArchetypeContact";

/** A site keeps the authored frame even when its surface extends behind it. */
export function declareContact({ frame, shape }: Contact.IInput): Contact.Site {
  switch (shape.type) {
    case "grip":
    case "edge":
    case "ledge":
      return {
        frame,
        width: shape.length,
        surface: {
          type: "span",
          length: shape.length,
          ...(shape.type === "edge" ? {} : {
            radius: shape.type === "grip" ? shape.radius :
              { operator: "*", left: 0.5, right: shape.thickness },
          }),
        },
        ...(shape.type === "grip" ? { holds: { turnX: { type: "open" } } } : {}),
      };
    case "round":
      return { frame, surface: shape, holds: { turnY: { type: "open" } } };
    case "pad":
    case "seat":
      return {
        frame,
        width: shape.width,
        depth: shape.depth,
        surface: {
          type: "rectangle", width: shape.width, depth: shape.depth,
          ...(shape.type === "seat" ? { frame: {
            position: { x: 0, y: 0, z: { operator: "*", left: -0.5, right: shape.depth } },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          } } : {}),
        },
      };
  }
}
