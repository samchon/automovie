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
 * A size means what `IAutoMovieModelSite` says of it: a width and a depth are a
 * rectangle, a length is a span along `+X` with its thickness, and a radius alone
 * is a round face. A width and a height are an opening, which lies square to its
 * way through, on the middle of its lower edge. What the place is for is not asked.
 *
 * @param site The site as its author declares it.
 * @returns The field that states its surface, or none where it touches at a point,
 *   where its author states `outline: "face"`, whose face the rig reading takes
 *   from the part itself, or where a size it needs stands nowhere.
 */
export function contactSurface(
  site: Site,
): Readonly<Pick<Site, "surface">> {
  const { width, depth, height, radius, outline } = site;
  if (outline === "face" || site.passes !== undefined) return {};
  if (outline !== undefined)
    return { surface: { type: "patch", outline: outline.map(({ x, z }) => ({ x, z })) } };
  if (width !== undefined) {
    if (depth !== undefined) return { surface: { type: "rectangle", width, depth } };
    return height === undefined || !stated(height)
      ? {}
      : {
          surface: {
            type: "rectangle",
            width,
            depth: height,
            frame: {
              position: { x: 0, y: share(0.5, height), z: 0 },
              rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
            },
          },
        };
  }
  const length: Size | undefined =
    site.length ??
      (site.to === undefined ? undefined : { between: [site.at, site.to] });
  if (length === undefined)
    return radius === undefined || !stated(radius)
      ? {}
      : { surface: roundFace(radius) };
  if (radius !== undefined) return { surface: { type: "span", length, radius } };
  if (site.aperture === undefined)
    return "limb" in site.at ? {} : { surface: { type: "span", length } };
  const thick: Size | undefined = halved(site.aperture);
  return thick === undefined
    ? {}
    : { surface: { type: "span", length, radius: thick } };
}
type Site = IAutoMovieModelDeclaration.INode<IAutoMovieModelSite, string>;
type Bind = IAutoMovieModelDeclaration.IBind<number, string>;

type Size = IAutoMovieModelDeclaration.IBind<IAutoMovieModelSite.Size, string>;

/** Whether the author states a size, so that it needs no part to be measured. */
function stated(size: Size): size is Bind {
  return typeof size === "number" || "dimension" in size || "operator" in size || "function" in size;
}

/** The radius of a round body of a thickness. A part gives half its size itself. */
function halved(thickness: Size): Size | undefined {
  if (stated(thickness)) return share(0.5, thickness);
  return "part" in thickness ? thickness : undefined;
}

function share(factor: number, size: Bind): Bind {
  return typeof size === "number" ? factor * size : scaled(factor, size);
}
