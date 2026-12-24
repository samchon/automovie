import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { roundFace } from "./roundFace";

/**
 * The surface at which a site touches, from the sizes its author states, in the
 * site's own frame with `+Y` outward.
 *
 * A size means what `IAutoMovieModelSite` says of it: what is held or stood on
 * along `+X` is a span with its thickness, what has a width and a depth is a
 * rectangle, and what has a radius is a round face. An opening lies square to its
 * way through, on the middle of its lower edge. No prop is named here.
 *
 * @param site The site as its author declares it.
 * @returns The fields that state its surface, or none where it touches at a point,
 *   where its author states `outline: "face"`, whose face the rig reading takes
 *   from the part itself, or where a size it needs stands nowhere.
 */
export function contactSurface(
  site: Site,
): Readonly<Pick<Site, "surface" | "surfaceFrame">> {
  const { width, depth, height, radius, outline } = site;
  switch (site.kind) {
    case "handle":
    case "bar":
    case "rein":
    case "ledge": {
      const length: Size | undefined =
        site.length ??
          (site.to === undefined ? undefined : { between: [site.at, site.to] });
      if (length === undefined) return {};
      if (site.kind === "bar" && radius !== undefined)
        return { surface: { type: "span", length, radius } };
      if (site.aperture === undefined)
        return "limb" in site.at ? {} : { surface: { type: "span", length } };
      const thick: Size | undefined = halved(site.aperture);
      return thick === undefined
        ? {}
        : { surface: { type: "span", length, radius: thick } };
    }
    case "surface":
    case "stirrup":
    case "cavity":
      if (outline === "face") return {};
      if (outline !== undefined)
        return { surface: { type: "patch", outline: outline.map(({ x, z }) => ({ x, z })) } };
      return width === undefined || depth === undefined
        ? {}
        : { surface: { type: "rectangle", width, depth } };
    case "seat": {
      if (width === undefined || depth === undefined || !stated(depth))
        return {};
      // A measured width has no halves to state corners by.
      if (!stated(width))
        return {
          surface: { type: "rectangle", width, depth },
          surfaceFrame: {
            position: { x: 0, y: 0, z: share(-0.5, depth) },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        };
      const left: Bind = share(-0.5, width);
      const right: Bind = share(0.5, width);
      const back: Bind = share(-1, depth);
      return {
        surface: {
          type: "patch",
          outline: [
            { x: left, z: back },
            { x: right, z: back },
            { x: right, z: 0 },
            { x: left, z: 0 },
          ],
        },
      };
    }
    case "aperture":
      return width === undefined || height === undefined || !stated(height)
        ? {}
        : {
            surface: { type: "rectangle", width, depth: height },
            surfaceFrame: {
              position: { x: 0, y: share(0.5, height), z: 0 },
              rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
            },
          };
    case "socket":
    case "circular-aperture":
    case "hook":
      return radius === undefined || !stated(radius)
        ? {}
        : { surface: roundFace(radius) };
    case "stack-top":
    case undefined:
      return {};
  }
}
type Site = IAutoMovieModelDeclaration.INode<IAutoMovieModelSite, string>;
type Bind = IAutoMovieModelDeclaration.IBind<number, string>;

type Size = IAutoMovieModelDeclaration.IBind<IAutoMovieModelSite.Size, string>;

/** Whether the author states a size, so that it needs no part to be measured. */
function stated(size: Size): size is Bind {
  return typeof size === "number" || "dimension" in size || "operator" in size;
}

/** The radius of a round body of a thickness. A part gives half its size itself. */
function halved(thickness: Size): Size | undefined {
  if (stated(thickness)) return share(0.5, thickness);
  return "part" in thickness ? thickness : undefined;
}

function share(factor: number, size: Bind): Bind {
  return typeof size === "number" ? factor * size : scaled(factor, size);
}
