/** Lowercase a joint name and drop separators without stripping any tool prefix. */
export function normalizeJointKey(name: string): string {
  return name.toLowerCase().replace(/[\s_.:|-]/gu, "");
}
