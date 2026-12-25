import type { IAutoMovieSpaceLayer } from "@automovie/interface";

/**
 * Build the original room, track, stand-pipe, floor and convex-cell fixture.
 * semantic=true omits convex cells. Defaults and metre extents are preserved
 * without geometric admission.
 */
export function roomEnvironment(
  props: {
    id?: string;
    space?: string;
    /** Half-extent of the room box on `x`/`z`, centred on the origin. */
    half?: number;
    /** Floor height of the room box. */
    floor?: number;
    /** Ceiling height of the room box. */
    ceiling?: number;
    /** Leave the logical space purely semantic (no convex cells). */
    semantic?: boolean;
  } = {},
): IAutoMovieSpaceLayer {
  const id: string = props.id ?? "suite";
  const space: string = props.space ?? "suite-room";
  const half: number = props.half ?? 8;
  const floor: number = props.floor ?? -4;
  const ceiling: number = props.ceiling ?? 4;
  return {
    id,
    units: [{ id: "unit", spaces: [space] }],
    elements: [
      { id: "root", kind: "building", space },
      { id: "track", kind: "curtain-track", space },
      { id: "stand-pipe", kind: "service-port", space },
    ],
    spaces: [
      {
        id: space,
        kind: "room",
        parent: null,
        surfaces: ["room-floor"],
        cells:
          props.semantic === true
            ? []
            : [
                {
                  id: "room-cell",
                  planes: [
                    { normal: { x: -1, y: 0, z: 0 }, offset: half },
                    { normal: { x: 1, y: 0, z: 0 }, offset: half },
                    { normal: { x: 0, y: -1, z: 0 }, offset: -floor },
                    { normal: { x: 0, y: 1, z: 0 }, offset: ceiling },
                    { normal: { x: 0, y: 0, z: -1 }, offset: half },
                    { normal: { x: 0, y: 0, z: 1 }, offset: half },
                  ],
                },
              ],
      },
    ],
    boundaries: [
      { id: "window-wall", kind: "wall", spaces: [space], elements: ["track"] },
    ],
    openings: [],
    connectors: [],
  };
}
