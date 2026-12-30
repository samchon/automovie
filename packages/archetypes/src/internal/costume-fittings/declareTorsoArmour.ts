import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { sheetOf } from "../yielding-parts/sheetOf";
import type { IArmourShell } from "./IArmourShell";

/**
 * Front, back and sides leave the neck and arms open. A cuirass is of stiff plates,
 * and its breast swings from the edge of the left side. No strap is drawn at the right
 * side. A strap over each shoulder stands on the back and meets the breast when it is
 * shut.
 *
 * A mail shirt has no opening. What rests on the shoulders, down to the arm openings,
 * keeps its form there. All below is one part that goes round the trunk at the front and
 * the back of it. It keeps its form too, and is a limp sheet only by its author's `mail`.
 */
export function declareTorsoArmour(
  mail: boolean,
  fitted: boolean,
  build: AutoMovieArchetypeArmour.IBuild,
  color: string,
): IArmourShell {
  const { neck, shoulder, arm, spread } = build.torso;
  const share = (
    of: IArmourShell.Length,
    factor: IArmourShell.Length,
  ): IArmourShell.Length =>
    ({ operator: "*", left: factor, right: of });
  const height = { dimension: "height" } as const;
  const width = share({ dimension: "width" }, mail && !fitted ? spread : 1);
  const depth = { dimension: "depth" } as const;
  const wall = { dimension: "thickness" } as const;
  // A front and a back reach from the neck opening down to the hem, or to the arm openings of mail.
  const panel = share(height, { operator: "-", left: mail ? arm : 1, right: shoulder });
  const strap = {
    width: share(width, share({ operator: "-", left: 1, right: neck }, 0.5)),
    height: share(height, shoulder),
  };
  const flank = {
    height: share(height, { operator: "-", left: 1, right: arm }),
    depth: { operator: "-", left: depth, right: share(wall, 2) },
  } as const;
  const look = {
    color,
    surface: "steel",
  } as const;
  const reach = {
    x: share(width, 0.5),
    y: share(height, -0.5),
    panel: share(height, mail ? { operator: "-", left: 0.5, right: arm } : -0.5),
    z: share(depth, 0.5),
  };
  const faces = [
    { id: "front", yoke: "frontYoke", z: reach.z, face: "max" },
    { id: "back", yoke: "backYoke", z: share(depth, -0.5), face: "min" },
  ] as const;
  const sides = [
    { id: "left", x: reach.x, face: "max" },
    { id: "right", x: share(width, -0.5), face: "min" },
  ] as const;
  const ring = (y: IArmourShell.Length, inset: IArmourShell.Length) => {
    const x: IArmourShell.Length = {
      operator: "-",
      left: reach.x,
      right: inset,
    };
    const z: IArmourShell.Length = {
      operator: "-",
      left: reach.z,
      right: inset,
    };
    return [
      { x: share(x, -1), y, z: share(z, -1) },
      { x, y, z: share(z, -1) },
      { x, y, z },
      { x: share(x, -1), y, z },
    ];
  };
  return {
    parts: [
      ...faces.flatMap((face): IArmourShell.Part[] => [
        {
          id: face.id,
          ...look,
          shape: { type: "box", width, height: panel, depth: wall },
        },
        ...sides.map(
          (side): IArmourShell.Part => ({
            id: `${face.id}-${side.id}-shoulder`,
            ...look,
            shape: {
              type: "box",
              width: strap.width,
              height: strap.height,
              depth: wall,
            },
          }),
        ),
      ]),
      ...sides.map(
        (side): IArmourShell.Part => ({
          id: `${side.id}-strap`,
          ...look,
          shape: {
            type: "box",
            width: strap.width,
            height: wall,
            depth: flank.depth,
          },
        }),
      ),
      ...(mail
        ? [
            {
              id: "skirt",
              ...look,
              shape: {
                type: "loft",
                closed: true,
                outer: [ring(0, 0), ring(flank.height, 0)],
                inner: [ring(0, wall), ring(flank.height, wall)],
              },
              ...sheetOf(build.mail, "y", faces.map(({ yoke }) => yoke)),
            } as const,
          ]
        : sides.map(
            (side): IArmourShell.Part => ({
              id: side.id,
              ...look,
              shape: {
                type: "box",
                width: wall,
                height: flank.height,
                depth: flank.depth,
              },
            }),
          )),
    ],
    connections: [
      ...faces.flatMap((face): IArmourShell.Connection[] => [
        {
          parent: { part: null, offset: { y: reach.panel, z: face.z } },
          child: { part: face.id, align: { y: "min", z: face.face } },
        },
        ...sides.map(
          (side): IArmourShell.Connection => ({
            parent: { part: face.id, align: { x: side.face, y: "max" } },
            child: {
              part: `${face.id}-${side.id}-shoulder`,
              align: { x: side.face, y: "min" },
            },
          }),
        ),
      ]),
      ...sides.map(
        (side): IArmourShell.Connection => ({
          parent: {
            part: `back-${side.id}-shoulder`,
            align: { x: side.face, y: "max", z: "max" },
          },
          child: {
            part: `${side.id}-strap`,
            align: { x: side.face, y: "max", z: "min" },
          },
        }),
      ),
      ...(mail
        ? [
            {
              parent: { part: null, offset: { y: reach.y } },
              child: { part: "skirt", align: { y: "min" } },
            } as const,
          ]
        : sides.map(
            (side): IArmourShell.Connection => ({
              parent: { part: null, offset: { x: side.x, y: reach.y } },
              child: { part: side.id, align: { x: side.face, y: "min" } },
            }),
          )),
    ],
    sites: mail
      ? faces.map(
          (face): IArmourShell.Site => ({
            id: face.yoke,
            at: { part: face.id, align: { y: "min" } },
            width,
            depth: wall,
          }),
        )
      : undefined,
    joints: mail
      ? undefined
      : [
          {
            id: "open",
            kind: "hinge",
            at: { part: "left", align: { x: "max", z: "max" } },
            travel: build.opening.cuirass,
            carries: ["front", "front-left-shoulder", "front-right-shoulder"],
          },
        ],
  };
}
