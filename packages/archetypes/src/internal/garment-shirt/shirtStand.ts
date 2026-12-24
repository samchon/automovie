import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/**
 * A straight band round the neck, seen from behind with the centre back at the chart's
 * origin and the wearer's right at positive `X`. Each side is as long as the unknown
 * `<side>.neckline`, and past it the band laps over the other end and comes down in a
 * round corner.
 *
 * @reference maria-korosteleva/GarmentCode `d449629979` (MIT), `assets/garment_programs/collars.py`
 *   130-176, `Turtle`: the straight band as long as its neckline.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/collarstand.mjs`
 *   37-57: the round ends.
 */
export function shirtStand(props: {
  height: number;
  /** How far each end runs past the centre front. */
  lap: number;
  allowance: number;
  segments: number;
}): Pick<IAutoMovieGarmentDeclaration.IPiece, "id" | "grain" | "runs"> {
  const { height, lap, allowance, segments } = props;
  /** A place on a side, by its way out from the centre front. */
  const at = (
    side: "left" | "right",
    out: number,
    y: number,
  ): IAutoMovieGarmentDeclaration.IPoint => {
    const way: number = side === "left" ? -1 : 1;
    return { x: { at: way * out, plus: { [`${side}.neckline`]: way } }, y };
  };
  const front = (side: "left" | "right") => ({
    opening: `${side}.placket`,
    allowance,
    ...(lap ? { segments } : {}),
  });
  return {
    id: "stand",
    grain: { x: 0, y: 1 },
    runs: [
      ...(lap ? [{ id: "lap.left", from: at("left", lap, 0), allowance }] : []),
      { id: "bottom.left", from: at("left", 0, 0), allowance },
      { id: "bottom.right", from: { x: 0, y: 0 }, allowance },
      ...(lap ? [{ id: "lap.right", from: at("right", 0, 0), allowance }] : []),
      {
        id: "right",
        from: at("right", lap, 0),
        ...front("right"),
        ...(lap ? { bend: [at("right", lap, height / 2), at("right", lap, height)] as const } : { through: [at("right", 0, height / 2)] }),
      },
      { id: "top.right", from: at("right", 0, height), allowance },
      { id: "top.left", from: { x: 0, y: height }, allowance },
      {
        id: "left",
        from: at("left", 0, height),
        ...front("left"),
        ...(lap ? { bend: [at("left", lap, height), at("left", lap, height / 2)] as const } : { through: [at("left", 0, height / 2)] }),
      },
    ],
  };
}
