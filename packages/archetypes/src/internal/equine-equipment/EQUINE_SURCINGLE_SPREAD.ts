/*
 * An equid's vaulting tack, laid on its body: a surcingle round the barrel
 * behind the withers with two handles on top, and a back pad behind it, the
 * equipment FEI vaulting is performed on (https://www.fei.org/vaulting). The
 * USEF vaulting rules give "two solid handles" and the pad's extent, "max. 80
 * cm from the back edge of the surcingle to the back"; Equestrian Australia's
 * rules, harmonised with the FEI's, cap the handles at 240 mm apart and the pad
 * at "3 cm thick including cover"
 * (https://usef.org/forms-pubs/QGJpESAxi3s/va-vaulting-division,
 * https://www.equestrian.org.au/sites/default/files/Vaulting%20Rule%20Changes%20Effective%201.7.19_0.pdf).
 * The values below lie inside those limits; where they are below a limit they
 * are estimates.
 *
 * The contacts are the two handles a vaulter holds (`leftHandle`,
 * `rightHandle`), the pad's top a vaulter kneels and stands on (`pad`) and the
 * seat astride on the pad just behind the surcingle (`seat`), mounted from the
 * near side as a vaulter on the left rein is. The bridle, side reins and lunge
 * line are not laid: the vaulter holds none of them. No maker's weight was
 * read, so every part is massless.
 */
/**
 * The handles' centres apart, metres: inside the 240 mm the harmonised rules
 * allow (estimate).
 */
export const EQUINE_SURCINGLE_SPREAD: number = 0.22;
