/** The same name on the other side of the body. A name without a side stays. */
export function exchangeSide(name: string): string {
  return name.replace(
    /^(?:left|right)(?=$|[A-Z])|(?:Left|Right)$/,
    (side) => OTHER[side]!,
  );
}

const OTHER: Readonly<Record<string, string>> = {
  left: "right",
  right: "left",
  Left: "Right",
  Right: "Left",
};
