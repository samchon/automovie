import type { IHumanEarForm } from "./face/IHumanEarForm";
import type { IHumanDigitForm } from "./limb/IHumanDigitForm";
import type { IHumanLimbForm } from "./limb/IHumanLimbForm";

/**
 * Optional per-part anatomical relief forms for sketching a person's skin.
 * Any omitted part defaults to the package's reference form.
 */
export interface IHumanSkinForms {
  readonly head?: IHumanLimbForm;
  readonly ear?: IHumanEarForm;
  readonly trunk?: IHumanLimbForm;
  readonly arm?: IHumanLimbForm;
  readonly leg?: IHumanLimbForm;
  readonly palm?: IHumanLimbForm;
  readonly fingers?: Readonly<Record<string, IHumanDigitForm>>;
  readonly foot?: IHumanLimbForm;
  readonly toes?: Readonly<Record<string, IHumanDigitForm>>;
}
