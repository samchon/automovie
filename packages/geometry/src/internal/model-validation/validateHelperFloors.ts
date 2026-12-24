import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperFloor,
  IAutoMovieSkeleton,
  IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

/**
 * Admit the floors of a skeleton's helpers.
 *
 * Each floor needs a normal of some length and a chain of helpers, each the
 * parent of the next. A relief needs a direction along its plane, a step and two
 * full rows and columns of heights. Every clearance is at least zero. A point names only the
 * joint that carries the plane and helpers that ride the chain, with one weight
 * at least zero for each and a positive sum.
 *
 * @param skeleton The skeleton declaring the helpers.
 * @param path Diagnostic path of `skeleton`.
 * @param collector Receives the violations.
 */
export function validateHelperFloors(
  skeleton: IAutoMovieSkeleton,
  path: string,
  collector: IAutoMovieViolationAppendRotationSink,
): void {
  const parents: Map<string, string> = new Map(
    (skeleton.helpers ?? []).map(
      ({ bone, parent }: IAutoMovieHelperBone): [string, string] => [
        bone,
        parent,
      ],
    ),
  );
  const surface = (
    { normal, relief }: Pick<IAutoMovieHelperFloor, "normal" | "relief">, sp: string,
  ): void => {
    if (Math.hypot(normal.x, normal.y, normal.z) === 0)
      collector.push("range", `${sp}.normal`, "a surface's normal must have a length", normal);
    if (relief === undefined) return;
    const { along, step, columns, heights }: IAutoMovieHelperFloor.IRelief = relief;
    const across: number = Math.hypot(
      normal.y * along.z - normal.z * along.y,
      normal.z * along.x - normal.x * along.z,
      normal.x * along.y - normal.y * along.x,
    );
    if (across === 0)
      collector.push("range", `${sp}.relief.along`, "a relief's direction must have a part along its plane", along);
    if (step <= 0)
      collector.push("range", `${sp}.relief.step`, "a relief's step must be metres above zero", step);
    if (
      columns < 2 ||
      heights.length < 2 * columns ||
      heights.length % columns !== 0
    )
      collector.push(
        "range", `${sp}.relief.heights`, "a relief needs two columns or more and two full rows or more", heights.length,
      );
  };
  (skeleton.floors ?? []).forEach((
    floor: IAutoMovieHelperFloor,
    f: number,
  ): void => {
    const { ceiling, chain, end, points }: IAutoMovieHelperFloor = floor;
    const fp: string = `${path}.floors[${f}]`;
    surface(floor, fp);
    if (ceiling !== undefined) surface(ceiling, `${fp}.ceiling`);
    if (end.clearance < 0)
      collector.push("range", `${fp}.end.clearance`, "clearance must be metres at least zero", end.clearance);
    if (chain.length === 0) {
      collector.push("range", `${fp}.chain`, "a floor needs at least one helper", chain);
      return;
    }
    chain.forEach((
      { bone, clearance }: IAutoMovieHelperFloor.IJoint,
      i: number,
    ): void => {
      if (!parents.has(bone))
        collector.push("type", `${fp}.chain[${i}].bone`, `"${bone}" is not a helper of the skeleton`, bone);
      else if (i > 0 && parents.get(bone) !== chain[i - 1]!.bone)
        collector.push("type", `${fp}.chain[${i}].bone`, `"${bone}" does not ride "${chain[i - 1]!.bone}"`, bone);
      if (clearance < 0)
        collector.push("range", `${fp}.chain[${i}].clearance`, "clearance must be metres at least zero", clearance);
    });

    const first: string = chain[0]!.bone;
    const carried: Set<string> = new Set([first]);
    for (const [bone, parent] of parents)
      if (carried.has(parent)) carried.add(bone);
    carried.add(parents.get(first) ?? first);
    points.forEach((
      { joints, weights }: IAutoMovieHelperFloor.IPoint,
      i: number,
    ): void => {
      joints.forEach((joint, k): void => {
        if (!carried.has(joint))
          collector.push("type", `${fp}.points[${i}].joints[${k}]`, `"${joint}" neither carries the floor nor rides its chain`, joint);
      });
      if (
        weights.length !== joints.length || weights.some((weight) => weight < 0) || weights.every((
        weight,
      ) => weight === 0)
      )
        collector.push(
          "range", `${fp}.points[${i}].weights`,
          "a point needs one weight at least zero for each joint and a positive sum", weights,
        );
    });
  });
}
