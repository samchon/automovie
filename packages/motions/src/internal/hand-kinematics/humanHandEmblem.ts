import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanHandShape,
} from "@automovie/interface";

/**
 * The finger joints of an emblem shape, clinical degrees (every angle
 * provisional: set from the shape's description, no measured source read).
 * Parameter side: The hand.
 * Parameter form: The shape.
 * Returns: Angles for every finger and thumb segment of that hand.
 */
export function humanHandEmblem(
  side: AutoMovieHumanSide,
  form: IAutoMovieMotionHumanHandShape.Emblem,
): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
  const out: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = {};
  const digits: readonly string[] = ["Index", "Middle", "Ring", "Little"];

  // How many fingers stand straight, from the forefinger on.
  const straight: number =
    form === "thumbUp" || form === "snap"
      ? 0
      : form === "ok"
        ? 4
        : form === "victory" || form === "crossed" || form === "quotes"
          ? 2
          : form === "count5"
            ? 4
            : Number(form.slice(5));
  digits.forEach((digit: string, index: number): void => {
    const open: boolean = index < straight;
    for (const segment of ["Proximal", "Intermediate", "Distal"]) {
      const bone: AutoMovieHumanoidBone =
        `${side}${digit}${segment}` as AutoMovieHumanoidBone;

      // A spread or a crossing turns the two straight fingers' knuckles.
      const lean: number =
        segment !== "Proximal" || index > 1
          ? 0
          : (form === "victory" ? 10 : form === "crossed" ? -8 : 0) *
            (index === 0 ? -1 : 1);
      const hooked: number =
        form === "quotes" && open
          ? segment === "Proximal"
            ? 10
            : segment === "Intermediate"
              ? 70
              : 40
          : form === "ok" && index === 0
            ? segment === "Proximal"
              ? 60
              : segment === "Intermediate"
                ? 70
                : 30
            : form === "snap" && index === 1
              ? segment === "Distal"
                ? 20
                : 60
              : open
                ? 0
                : segment === "Proximal"
                  ? 85
                  : segment === "Intermediate"
                    ? 95
                    : 90;
      out[bone] = [hooked, lean, 0];
    }
  });

  // The thumb: straight for a thumbs up and a five, bent to the ring or the
  // middle finger's tip, folded over the fingers otherwise.
  const thumb: readonly [number, number] =
    form === "thumbUp" || form === "count5"
      ? [0, 0]
      : form === "ok" || form === "snap"
        ? [30, 25]
        : [40, 50];
  out[`${side}ThumbMetacarpal` as AutoMovieHumanoidBone] = [0, 0, 0];
  out[`${side}ThumbProximal` as AutoMovieHumanoidBone] = [thumb[0], 0, 0];
  out[`${side}ThumbDistal` as AutoMovieHumanoidBone] = [thumb[1], 0, 0];
  return out;
}
