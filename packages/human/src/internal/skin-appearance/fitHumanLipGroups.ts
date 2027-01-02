import type { IHumanPigmentFit } from "./IHumanPigmentFit";

interface ILipGroup {
  readonly lip: IHumanPigmentFit;
  readonly skin: IHumanPigmentFit;
}

const GROUPS: readonly ILipGroup[] = [
  {
    lip: { melanin: 0.1309280395507813, haemoglobin: 0.2990837050237752, residual: 4.4523894423927235 },
    skin: { melanin: 0.1495361328125, haemoglobin: 0.013246417158031832, residual: 1.0574395920636692 },
  },
  {
    lip: { melanin: 0.08015632629394534, haemoglobin: 0.06887927358512906, residual: 2.138378810056185 },
    skin: { melanin: 0.0627170138888889, haemoglobin: 0.009376707791770477, residual: 1.2444675269266752 },
  },
  {
    lip: { melanin: 0.08067851596408417, haemoglobin: 0.06965967266690594, residual: 2.0662385701228563 },
    skin: { melanin: 0.06111335754394531, haemoglobin: 0.008829885458571657, residual: 1.6247000648208798 },
  },
  {
    lip: { melanin: 0.05255889892578125, haemoglobin: 0.06709217316023287, residual: 4.117461022917994 },
    skin: { melanin: 0.0458240509033203, haemoglobin: 0.008896454951331638, residual: 0.9874238965307597 },
  },
];

/**
 * Measured lip-versus-skin chromophore group fits ordered from darkest to
 * lightest reference population.
 */
export function fitHumanLipGroups(): ILipGroup[] {
  return GROUPS.map((group: ILipGroup): ILipGroup => ({
    lip: { ...group.lip },
    skin: { ...group.skin },
  }));
}
