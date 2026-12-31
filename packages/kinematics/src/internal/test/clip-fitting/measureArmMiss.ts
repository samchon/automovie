/** An arm of two links of 1 m each that hangs from its root and turns in one plane. */
export interface IArmPose {
  /** Place of the root, metres. */
  readonly x: number;
  readonly y: number;

  /** Turns of the root and of both joints, degrees, each against what is before it. */
  readonly turns: readonly [root: number, shoulder: number, elbow: number];
}

/** Greatest distance of any joint or the tip, metres, and the greatest turn of any link, degrees, between two poses. */
export function measureArmMiss(one: IArmPose, other: IArmPose): { readonly distance: number; readonly angle: number } {
  const [a, b] = [placeArm(one), placeArm(other)];
  return {
    distance: Math.max(...a.points.map(([x, y], i) => Math.hypot(x - b.points[i]![0], y - b.points[i]![1]))),
    angle: Math.max(...a.turns.map((turn, i) => Math.abs(turn - b.turns[i]!))),
  };
}

function placeArm({ x, y, turns: [root, shoulder, elbow] }: IArmPose): {
  readonly points: readonly (readonly [x: number, y: number])[];
  readonly turns: readonly number[];
} {
  const turns: readonly number[] = [root, root + shoulder, root + shoulder + elbow];
  const [upper, lower] = turns.slice(1).map((turn) => (turn * Math.PI) / 180);
  const middle = [x + Math.sin(upper!), y - Math.cos(upper!)] as const;
  return {
    points: [[x, y], middle, [middle[0] + Math.sin(lower!), middle[1] - Math.cos(lower!)]],
    turns,
  };
}
