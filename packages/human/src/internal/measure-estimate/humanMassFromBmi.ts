/** Mass in kilograms from a body mass index in kg/m² and a stature in millimetres. */
export function humanMassFromBmi(bmi: number, stature: number): number {
  return (bmi * stature * stature) / 1e6;
}
