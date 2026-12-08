

/** Construct a world point selector from its coordinates in metres. */
export function geometrySelectorTestPoint(x: number, y: number, z: number) {
  return {
    kind: "point" as const,
    position: { x, y, z },
  };
}
