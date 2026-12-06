import type { ISpring } from "./ISpring";

/**
 * The reason a spring cannot be read, null where it can.
 */
export function refuse(name: string, spring: ISpring): string | null {
  return spring.frequency <= 0
    ? `the ${name} frequency ${spring.frequency} Hz is not positive`
    : spring.damping < 0
      ? `the ${name} damping ratio ${spring.damping} is negative`
      : null;
}
