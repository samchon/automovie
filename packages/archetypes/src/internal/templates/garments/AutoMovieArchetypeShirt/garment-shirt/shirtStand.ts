import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/**
 * A straight band round the neck, seen from behind with the centre back at the chart's
 * origin and the wearer's right at positive `X`. Each side is as long as the unknown
 * `<side>.neckline`, and past it the band laps over the other end and comes down in a
 * round corner.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the round ends of its
 *   collar stand
 */
export function shirtStand(props: {
  height: number;
  /** Both ends continue past the centre front by the declared collar lap. */
  lapped: boolean;
  allowance: number;
  segments: number;
}): Pick<IAutoMovieGarmentDeclaration.IPiece, "id" | "grain" | "runs"> {
  const { height, lapped, allowance, segments } = props;
  /** A place on a side, by its way out from the centre front. */
  const at = (
    side: "left" | "right",
    past: boolean,
    y: IAutoMovieGarmentDeclaration.Coordinate,
  ): IAutoMovieGarmentDeclaration.IPoint => {
    const way: number = side === "left" ? -1 : 1;
    return {
      x: { at: 0, plus: { [`${side}.neckline`]: way, ...(past && { "collar.lap": way }) } },
      y,
    };
  };
  const middle = { at: 0, plus: { "collar.height": 0.5 } };
  const front = (side: "left" | "right") => ({
    opening: `${side}.placket`,
    allowance,
    ...(lapped ? { segments } : {}),
  });
  return {
    id: "stand",
    grain: { x: 0, y: 1 },
    runs: [
      ...(lapped ? [{ id: "lap.left", from: at("left", true, 0), allowance }] : []),
      { id: "bottom.left", from: at("left", false, 0), allowance },
      { id: "bottom.right", from: { x: 0, y: 0 }, allowance },
      ...(lapped ? [{ id: "lap.right", from: at("right", false, 0), allowance }] : []),
      {
        id: "right",
        from: at("right", true, 0),
        ...front("right"),
        ...(lapped ? { bend: [at("right", true, middle), at("right", true, height)] as const } : { through: [at("right", false, middle)] }),
      },
      { id: "top.right", from: at("right", false, height), allowance },
      { id: "top.left", from: { x: 0, y: height }, allowance },
      {
        id: "left",
        from: at("left", false, height),
        ...front("left"),
        ...(lapped ? { bend: [at("left", true, height), at("left", true, middle)] as const } : { through: [at("left", false, middle)] }),
      },
    ],
  };
}
