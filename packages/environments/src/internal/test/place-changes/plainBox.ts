import type { IAutoMoviePartLeaf } from "@automovie/interface";

/**
 * A plain block with a port to mount it by and a level area on top.
 *
 * @param size Width, height and depth, metres.
 * @param names Its own names of the port under its foot and of the two sites.
 */
export function plainBox(
  [width, height, depth]: readonly [number, number, number],
  {
    mount = "mount",
    top = "top",
    foot = "foot",
  }: { readonly mount?: string; readonly top?: string; readonly foot?: string } = {},
): IAutoMoviePartLeaf {
  const at = (y: number) => ({ xyz: [0, y, 0], xyzw: [0, 0, 0, 1] }) as const;
  return {
    type: "leaf",
    element: {
      shape: { type: "box", width, height, depth },
      color: "#8a7a68",
      roughness: 0.5,
      weight: { type: "measured", kg: 5 },
    },
    ports: { [mount]: { frame: at(-height / 2), accepts: "base" } },
    sites: {
      [top]: { frame: at(height / 2), surface: { type: "rectangle", width, depth } },
      [foot]: { frame: at(-height / 2), surface: { type: "point" } },
    },
  };
}
