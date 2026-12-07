import { constraint } from "./constraint";
import { range } from "./range";

/*
 * A finger's metacarpophalangeal joint (the knuckle): flexion 90 and
 * hyperextension 45, abduction 30 to either side, no axial turn. The upper
 * values of the active norms in McGraw-Hill's goniometry table (Prentice,
 * "Rehabilitation Techniques for Sports Medicine and Athletic Training", ch. 8:
 * MCP flexion 85-90, extension 30-45, abduction 20-30); the adduction toward
 * the middle finger mirrors the abduction, provisional (no located source
 * tabulates it apart). A two-freedom joint with no third freedom to read twice,
 * so its box of flexion and abduction is its own coordinate range and needs no
 * swing-twist gate.
 */
export const KNUCKLE = constraint(range(-45, 90), range(-30, 30), null);
