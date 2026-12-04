export const SHIN_UPPER_LID: Readonly<
  Record<
    "female" | "male",
    readonly [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ]
  >
> = {
  female: [
    [-12.77, -0.405],
    [-3.345, 9.527],
    [8.919, 3.497],
    [12.061, -4.764],
  ],
  male: [
    [-12.869, -0.972],
    [-7.529, 5.598],
    [7.375, 6.139],
    [12.382, -4.274],
  ],
};
