/**
 * A bowling pin's height and the radius of its round top, inches.
 *
 * @reference USBC, Equipment Specifications Manual, bowling pins, "Design",
 *   https://bowl.com/getmedia/7b8b2ee2-cd3a-4fe1-ba31-1389d8fc9bbf/es_manual.pdf:
 *   "a uniform arc with a radius of 1.273 inches", 1/32 inch either way.
 */
export const BOWLING_PIN_TOP: Readonly<{ height: number; radius: number }> = {
  height: 15,
  radius: 1.273,
};
