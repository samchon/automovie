import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";

/** Resolve an event directly on a uniform cycle clock, independent of count. */
export function repeatSeconds(
  { operation, start, end }: Context.IData<IAutoMovieMotionHumanOperationLength>,
): number | "timing" | "service" {
  if (operation.type === "traceAlong") {
    const { path, speed } = operation.props;
    if (
      start !== undefined ||
      end !== undefined ||
      path.type !== "circle" ||
      typeof speed !== "number"
    )
      return "service";
    const { radius, turns = 1 } = path;
    if (typeof radius !== "number" || typeof turns !== "number")
      return "service";
    if (
      !(radius > 0 &&
      speed > 0 &&
      Number.isSafeInteger(turns) &&
      turns !== 0)
    )
      return "timing";
    // A negative number of turns runs the circle the other way, in the same time.
    const seconds = 2 * Math.PI * (radius / speed) * Math.abs(turns);
    return seconds > 0 && Number.isFinite(seconds) ? seconds : "timing";
  }
  if (operation.type !== "of") return "service";
  const { count, events, firstEvent, stroke, speed, cycleSeconds, envelope } = operation.props;
  if (!Number.isSafeInteger(count) || count <= 0) return "timing";
  if (envelope && envelope !== "flat") return "service";
  let period = cycleSeconds;
  if (period === undefined) {
    if (speed === undefined || stroke.type !== "between") return "service";
    if (!(speed > 0 && Number.isFinite(speed))) return "timing";
    const { from, to } = stroke;
    const mouth = from.target;
    const inside = to.target;
    // A pure translation along one socket axis travels its depth each way.
    if (mouth.type !== "site" || inside.type !== "within" || inside.of.type !== "site" ||
        !mouth.entity || inside.of.entity !== mouth.entity || inside.of.site !== mouth.site ||
        mouth.along || inside.of.along || inside.depth === undefined ||
        from.effector.type !== "held" || to.effector.type !== "held" ||
        from.effector.prop !== to.effector.prop || from.effector.site !== to.effector.site ||
        from.effector.axis || to.effector.axis || from.offset || to.offset ||
        from.align !== "contact" || to.align !== "contact") return "service";
    period = 2 * inside.depth / speed;
  }
  if (!(period > 0 && Number.isFinite(period))) return "timing";
  function index(
    name: string | undefined,
    fallback: number,
  ): number | undefined {
    if (name === undefined) return fallback;
    if (name === firstEvent) return repeatSeconds.point(stroke.type, 1);
    if (!events || !name.startsWith(events)) return;
    const n = Number(name.slice(events.length));
    if (!Number.isSafeInteger(n) || n < 1 || n > count || name !== events + n)
      return;
    return repeatSeconds.point(stroke.type, n);
  }
  const first = index(start, 0);
  const last = index(end, count);
  if (first === undefined || last === undefined) return "service";
  return (last - first) * period;
}

export namespace repeatSeconds {
  /** In cycle units, pivots land at the end and returning strokes turn halfway. */
  export function point(
    stroke: IAutoMovieMotionHumanRepeat.IStroke["type"],
    cycle: number,
  ): number {
    return stroke === "pivot" ? cycle : cycle - 0.5;
  }
}
