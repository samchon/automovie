---
name: prompting
description: Writes documents and agent instructions, and organizes skills.
---

# Prompting

Change `AGENTS.md` or a skill only on the user's explicit order; otherwise propose the change.

Keep a sentence in `AGENTS.md` or a skill only if it passes all three tests:

1. It is the field's standard practice, or a project decision recorded only in the project's skill for decisions or in the owning folder's `AGENTS.md`.
2. It holds for every task of its kind, not for one session, campaign, user, language or incident.
3. It states what to do or check.

A sentence that describes the current implementation, such as a constant, a revision hash, a formula the code implements, an API call order or a folder inventory the tree shows, fails the third test. Delete it and keep only the practice sentence. Never update it to match the code.

| Read | For |
| --- | --- |
| [Documentation](documentation.md) | Write a document, comment, issue or pull request |
| [Instruction writing](instructions.md) | Write or revise agent instructions |
| [Skill structure](structure.md) | Organize entry files, skills or their links |
