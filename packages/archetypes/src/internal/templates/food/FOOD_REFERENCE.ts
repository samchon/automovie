export const FOOD_REFERENCE: Readonly<{
  bread: Readonly<{ length: number; width: number; height: number; tearTravel: number; mass: number }>;
  apple: Readonly<Record<string, never>>;
  drumstick: Readonly<{ length: number; diameter: number }>;
}> = {
  bread: { length: 0.3, width: 0.11, height: 0.08, tearTravel: 0.13, mass: 0.6 },
  apple: {},
  drumstick: { length: 0.12, diameter: 0.045 },
};
