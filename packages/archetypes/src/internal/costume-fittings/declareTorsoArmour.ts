import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import type { IArmourShell } from "./IArmourShell";

/**
 * Front, back and sides leave the neck and arms open. A cuirass's breast swings
 * from the edge of the left side, and a mail shirt has no opening.
 *
 * A strap over each shoulder stands on the back and meets the breast when it is
 * shut. Mail is drawn as stiff panels, and no strap is drawn at the right side.
 */
export function declareTorsoArmour(
  mail: boolean,
  fitted: boolean,
  build: AutoMovieArchetypeArmour.IBuild,
): IArmourShell {
  const { neck, shoulder, arm, spread } = build.torso;
  const share = (
    of: IArmourShell.Length,
    factor: number,
  ): IArmourShell.Length =>
    ({ operator: "*", left: factor, right: of });
  const height = { dimension: "height" } as const;
  const width = share({ dimension: "width" }, mail && !fitted ? spread : 1);
  const depth = { dimension: "depth" } as const;
  const wall = { dimension: "thickness" } as const;
  const panel = share(height, 1 - shoulder);
  const strap = {
    width: share(width, (1 - neck) / 2),
    height: share(height, shoulder),
  };
  const flank = {
    height: share(height, 1 - arm),
    depth: { operator: "-", left: depth, right: share(wall, 2) },
  } as const;
  const look = {
    color: mail ? build.mailColor : build.plateColor,
    surface: "steel",
  } as const;
  const reach = {
    x: share(width, 0.5),
    y: share(height, -0.5),
    z: share(depth, 0.5),
  };
  const faces = [
    { id: "front", z: reach.z, face: "max" },
    { id: "back", z: share(depth, -0.5), face: "min" },
  ] as const;
  const sides = [
    { id: "left", x: reach.x, face: "max" },
    { id: "right", x: share(width, -0.5), face: "min" },
  ] as const;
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
      ...sides.map(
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
      ),
    ],
    connections: [
      ...faces.flatMap((face): IArmourShell.Connection[] => [
        {
          parent: { part: null, offset: { y: reach.y, z: face.z } },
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
      ...sides.map(
        (side): IArmourShell.Connection => ({
          parent: { part: null, offset: { x: side.x, y: reach.y } },
          child: { part: side.id, align: { x: side.face, y: "min" } },
        }),
      ),
    ],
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
