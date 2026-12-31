import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactWithOptions } from "./contactWithOptions";

/** A site keeps the authored frame even when its surface extends behind it. */
export function declareContactOf(input: AutoMovieArchetypeContact.IInput): AutoMovieArchetypeContact.Site {
  const { frame, shape } = input;
  switch (shape.type) {
    case "grip":
      return contactWithOptions(input, {
        frame,
        width: shape.length,
        surface: { type: "span", length: shape.length, radius: shape.radius },
        holds: { turnX: { type: "open" } },
      });
    case "handle":
      return contactWithOptions(input, {
        frame,
        width: shape.length,
        surface: { type: "span", length: shape.length, radius: shape.radius },
      });
    case "edge":
      return contactWithOptions(input, {
        frame,
        width: shape.length,
        surface: { type: "span", length: shape.length },
      });
    case "ledge":
      return contactWithOptions(input, {
        frame,
        width: shape.length,
        surface: {
          type: "span",
          length: shape.length,
          radius: { operator: "*", left: 0.5, right: shape.thickness },
        },
      });
    case "round":
      return contactWithOptions(input, {
        frame,
        surface: {
          type: "round",
          radius: shape.radius,
          ...(shape.thickness === undefined ? {} : { thickness: shape.thickness }),
        },
        holds: { turnY: { type: "open" } },
      });
    case "pad":
      return contactWithOptions(input, {
        frame,
        width: shape.width,
        depth: shape.depth,
        surface: { type: "rectangle", width: shape.width, depth: shape.depth },
      });
    case "seat":
      return contactWithOptions(input, {
        frame,
        width: shape.width,
        depth: shape.depth,
        surface: {
          type: "rectangle",
          width: shape.width,
          depth: shape.depth,
          frame: {
            position: { x: 0, y: 0, z: { operator: "*", left: -0.5, right: shape.depth } },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      });
    case "point":
      return contactWithOptions(input, {
        frame,
        surface: { type: "point" },
      });
    case "opening":
      if (shape.depth === undefined)
        return contactWithOptions(input, {
          frame,
          width: shape.width,
          height: shape.height,
          surface: { type: "span", length: shape.width },
        });
      return contactWithOptions(input, {
        frame,
        width: shape.width,
        height: shape.height,
        depth: shape.depth,
        surface: { type: "rectangle", width: shape.width, depth: shape.depth },
      });
    case "mouth":
      return contactWithOptions(input, {
        frame,
        surface: {
          type: "round",
          radius: shape.radius,
          ...(shape.thickness === undefined ? {} : { thickness: shape.thickness }),
        },
        holds: { turnY: { type: "open" } },
      });
    case "wear":
    case "rest":
    case "top":
    case "inside":
    case "face":
      if ("radius" in shape)
        return contactWithOptions(input, {
          frame,
          surface: { type: "round", radius: shape.radius },
          holds: { turnY: { type: "open" } },
        });
      return contactWithOptions(input, {
        frame,
        width: shape.width,
        depth: shape.depth,
        surface: { type: "rectangle", width: shape.width, depth: shape.depth },
      });
    case "tip":
    case "mount":
      return contactWithOptions(input, {
        frame,
        surface: { type: "point" },
      });
    case "way":
      return contactWithOptions(input, {
        frame,
        width: shape.width,
        height: shape.height,
        depth: shape.depth,
        surface: { type: "rectangle", width: shape.width, depth: shape.depth },
      });
  }
}
