export const SLEDGEHAMMER_REFERENCE: Readonly<{
  sledgehammer: Readonly<
    Record<"length" | "head" | "headMass" | "mass", number>
  >;
  pickaxe: Readonly<Record<"length" | "headMass" | "mass", number>>;
}> = {
  sledgehammer: { length: 0.9, head: 0.2, headMass: 4.5, mass: 5.5 },
  pickaxe: { length: 0.9, headMass: 3.5, mass: 4.5 },
};
