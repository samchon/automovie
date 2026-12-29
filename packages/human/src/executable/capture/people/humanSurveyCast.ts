import { HUMAN_CAST } from "./HUMAN_CAST";

/**
 * Matched comparisons for the numerical survey. These additional subjects
 * do not enlarge the public gallery or change who may be shown.
 *
 * ESTIMATE. Retain the original age, frame, mass and tapes together. The
 * first comparison isolates jaw breadth. The others sample small changes
 * in millimetres within the spread of the declared heads, with unilateral
 * ear or eyelid changes. Pigment and hair use separate existing examples.
 * These comparisons are related by construction and are not held-out data.
 */
export function humanSurveyCast(): typeof HUMAN_CAST {
  const people: Record<string, typeof HUMAN_CAST[string]> = { ...HUMAN_CAST };
  const finishes = [HUMAN_CAST.hana!, HUMAN_CAST.imani!, HUMAN_CAST.ilyas!, HUMAN_CAST.tomas!];
  for (const [index, [id, source]] of Object.entries(HUMAN_CAST).entries()) {
    const count = source.parameters.body.ageYears! < 18 ? 4 : 3;
    for (let variant = 1; variant <= count; ++variant) {
      const parameters = structuredClone(source.parameters);
      const { head } = parameters;
      const side = index % 2 ? "left" : "right";
      if (variant === 1) head.mandibularWidth += 2;
      else {
        const pigment = finishes[(index + variant) % finishes.length]!.parameters.pigmentation!;
        parameters.pigmentation = { ...pigment };
        if (variant === 2) {
          head.face.nose.width += 1;
          head.earPair[side].protrusion += 2;
          head.face.mouth.width -= 1;
        } else {
          head.face.eyePair[side].palpebralFissureHeight += 0.5;
          head.face.intercanthalWidth += variant === 3 ? 1 : -1;
          const finish = finishes[(index + 1) % finishes.length]!.parameters.appearance!;
          const base = parameters.body.anatomy.sex === "female" ? HUMAN_CAST.hana! : HUMAN_CAST.tomas!;
          parameters.appearance = {
            ...(parameters.appearance ?? structuredClone(base.parameters.appearance!)),
            hair: structuredClone(finish.hair),
            skin: { ...finish.skin, wrinkles: source.parameters.appearance?.skin.wrinkles ?? 0 },
          };
        }
      }
      people[`${id}-${variant}`] = { name: `${source.name} ${variant}`, massKg: source.massKg, parameters };
    }
  }
  return people;
}
