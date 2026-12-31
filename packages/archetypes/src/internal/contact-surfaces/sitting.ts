import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

/**
 * A place to sit, whose origin is the middle of its front edge: the surface
 * reaches the whole `depth` behind it.
 *
 * @param site The site as its author declares it, with both sizes of its surface.
 * @returns The same site with that surface.
 */
export function sitting<const T extends ISizes>(
  site: T,
): T & ISeat<T["width"], T["depth"]>;
export function sitting(
  site: ISizes,
): ISizes & ISeat<ISizes["width"], ISizes["depth"]> {
  const { width, depth } = site;
  return {
    ...site,
    surface: {
      type: "rectangle",
      width,
      depth,
      frame: {
        position: {
          x: 0,
          y: 0,
          z: { operator: "*", left: -0.5, right: depth },
        },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
}
interface ISizes {
  width: IAutoMovieModelDeclaration.IBind<IAutoMovieModelSite.Size, string>;
  depth: IAutoMovieModelDeclaration.IBind<number, string>;
}

/** The surface behind the front edge, which keeps the names of the sizes. */
interface ISeat<Width, Depth> {
  surface: {
    type: "rectangle";
    width: Width;
    depth: Depth;
    frame: {
      position: { x: 0; y: 0; z: { operator: "*"; left: -0.5; right: Depth } };
      rotation: { x: 0; y: 0; z: 0; w: 1 };
    };
  };
}
