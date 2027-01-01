export const FOOD_SIZES: Readonly<{
  bread: Readonly<Record<string, never>>;
  apple: Readonly<{ stalkLength: number; stalkDiameter: number }>;
  drumstick: Readonly<{ knuckleLength: number; knuckleDiameter: number }>;
}> = {
  bread: {},
  apple: { stalkLength: 0.015, stalkDiameter: 0.004 },
  drumstick: { knuckleLength: 0.03, knuckleDiameter: 0.015 },
};
