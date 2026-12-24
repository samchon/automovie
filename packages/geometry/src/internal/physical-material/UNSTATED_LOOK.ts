/**
 * How a surface is drawn whose look neither the declaration nor its material states,
 * the one neutral look of every reader: a middle gray that is rather rough, chosen.
 * These are no measurements, so whoever takes one says so in a warning.
 */
export const UNSTATED_LOOK: { readonly color: string; readonly roughness: number } = {
  color: "#808080",
  roughness: 0.8,
};
